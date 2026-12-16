package umm3601;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import com.mongodb.MongoClientSettings;
import com.mongodb.ServerAddress;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;

import org.bson.Document;
import org.bson.types.ObjectId;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import io.javalin.Javalin;
import io.javalin.json.JavalinJackson3;
import umm3601.user.User;
import umm3601.user.UserController;

/**
 * NOTE: These tests require that you have an instance of
 * MongoDB running locally in order to pass. If they fail
 * and you're not sure why, make sure that you have MongoDB
 * running.
 */
@SuppressWarnings({ "MagicNumber" })
class ServerHttpSpec {

  private static final JavalinJackson3 JSON = new JavalinJackson3();

  private static MongoClient mongoClient;
  private static MongoDatabase db;
  private static Javalin app;
  private static HttpClient http;
  private static String samsId;

  @BeforeAll
  static void setupAll() {
    // Get the hostname of whatever computer is running MongoDB for us. If
    // `MONGO_ADDR` is set as a shell variable (which will happen on deployment),
    // then this should be the IP address of the computer (or VM or container)
    // running MongoDB. Otherwise we'll use `localhost`, assuming that MongoDB
    // is running on our development box.
    String mongoAddr = System.getenv().getOrDefault("MONGO_ADDR", "localhost");

    // Connect to the MongoDB instance, and create a database there called "test".
    mongoClient = MongoClients.create(
        MongoClientSettings.builder()
            .applyToClusterSettings(builder -> builder.hosts(Arrays.asList(new ServerAddress(mongoAddr))))
            .build());
    db = mongoClient.getDatabase("test");

    // Create a users collection in that DB, drop it so it's empty, and populate it with two users (Chris and Sam).
    MongoCollection<Document> userDocuments = db.getCollection("users");
    userDocuments.drop();
    List<Document> testUsers = new ArrayList<>();
    testUsers.add(
        new Document()
            .append("name", "Chris")
            .append("age", 25)
            .append("company", "UMM")
            .append("email", "chris@this.that")
            .append("role", "admin")
            .append("avatar", "https://gravatar.com/avatar/8c9616d6cc5de638ea6920fb5d65fc6c?d=identicon"));
    ObjectId samObjectId = new ObjectId();
    samsId = samObjectId.toHexString();
    Document sam = new Document()
        .append("_id", samObjectId)
        .append("name", "Sam")
        .append("age", 45)
        .append("company", "OHMNET")
        .append("email", "sam@frogs.com")
        .append("role", "viewer")
        .append("avatar", "https://gravatar.com/avatar/08b7610b558a4cbbd20ae99072801f4d?d=identicon");
    userDocuments.insertMany(testUsers);
    userDocuments.insertOne(sam);

    // Set things up so that if we try to access the path/resource `/boom`, we'll get back
    // an `IllegalStateException` with the message "kaboom". This essentially simulates a
    // server error so we can ensure that the right response is returned when that exception
    // is thrown.
    Controller boom = routes -> routes.get("/boom", ctx -> {
      throw new IllegalStateException("kaboom");
    });

    // Create and start a server with a mock `MongoClient` and our user controller and the boom controller.
    app = new Server(mock(MongoClient.class), new Controller[] {new UserController(db), boom})
        .configureJavalin()
        // Start on a randomly assigned port. We don't care what port we get assigned for these tests.
        .start(0);
    // Create an HTTP client, which we'll use to send requests to our server.
    http = HttpClient.newHttpClient();
  }

  // After all tests finish we stop the app (so the assigned port is released),
  // drop the test database (so it doesn't clutter other users of that MongoDB instance),
  // and close the MongoDB connection (connections are finite, and leaking them can block
  // access to the server).
  @AfterAll
  static void teardown() {
    if (app != null) {
      app.stop();
    }
    db.drop();
    mongoClient.close();
  }

  // Send a GET request to the provided `path` and return the HTTP response.
  private static HttpResponse<String> get(String path) throws IOException, InterruptedException {
    HttpRequest request = HttpRequest.newBuilder()
        .uri(URI.create("http://localhost:" + app.port() + path))
        .GET()
        .build();
    // The second argument is just a complicated way of saying that we want the body of the response in
    // a string.
    return http.send(request, HttpResponse.BodyHandlers.ofString());
  }

  // Get all the users and parse the body of the response into an array of `User` objects.
  private static User[] getUsers(String path) throws IOException, InterruptedException {
    HttpResponse<String> response = get(path);
    assertEquals(200, response.statusCode());
    return JSON.fromJsonString(response.body(), User[].class);
  }

  // Confirm that both seeded users are in the list of all users.
  @Test
  void getAllUsers() throws IOException, InterruptedException {
    User[] users = getUsers("/api/users");

    assertEquals(2, users.length);
    List<String> names = Arrays.stream(users).map(user -> user.name).sorted().toList();
    assertEquals(List.of("Chris", "Sam"), names);
  }

  @Test
  void getUserById() throws IOException, InterruptedException {
    HttpResponse<String> response = get("/api/users/" + samsId);

    assertEquals(200, response.statusCode());
    assertTrue(response.body().contains("\"name\":\"Sam\""));
  }

  // An improperly formatted ID should return a 400 (Bad Request) error.
  @Test
  void getUserByInvalidIdReturns400() throws IOException, InterruptedException {
    HttpResponse<String> response = get("/api/users/thisisnotanid");

    assertEquals(400, response.statusCode());
  }

  // A valid ID that doesn't correspond to a user in our "database" should return
  // a 404 (Not Found) error.
  @Test
  void getUserByMissingIdReturns404() throws IOException, InterruptedException {
    HttpResponse<String> response = get("/api/users/588935f5c668650dc77df581");

    assertEquals(404, response.statusCode());
  }

  @Test
  void unknownRouteReturns404() throws IOException, InterruptedException {
    HttpResponse<String> response = get("/no-such-route");

    assertEquals(404, response.statusCode());
  }

  @Test
  void uncaughtExceptionReturns500() throws IOException, InterruptedException {
    HttpResponse<String> response = get("/boom");

    assertEquals(500, response.statusCode());
    assertTrue(response.body().contains("kaboom"), response.body());
  }

  @Test
  void routeOverviewIsEnabled() throws IOException, InterruptedException {
    HttpResponse<String> response = get("/api");

    assertEquals(200, response.statusCode());
  }
}

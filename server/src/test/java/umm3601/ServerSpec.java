package umm3601;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.mongodb.client.MongoClient;

import org.junit.jupiter.api.Test;

import io.javalin.config.RoutesConfig;

class ServerSpec {

  private final MongoClient mongoClient = mock(MongoClient.class);

  @Test
  void configRoutesDelegatesToEveryController() {
    // Create two mock controllers
    Controller users = mock(Controller.class);
    Controller companies = mock(Controller.class);
    // Create a _real_ (not mock) `Server` with those two controllers.
    Server server = new Server(mongoClient, new Controller[] {users, companies});

    // Create a mock route config
    RoutesConfig routeConfig = mock(RoutesConfig.class);
    // Configure the routes on our server.
    server.configRoutes(routeConfig);

    // Verify that both controllers had `addRoutes` called on them, with the
    // route configuration as the argument.
    // This test essentially says:
    //   When configuring the routes on a server (`server.configRoutes()`),
    //   verify that every controller (passed in to `new Server()`)
    //   has its routes added (by `<controller>.addRoutes()`).
    verify(users).addRoutes(routeConfig);
    verify(companies).addRoutes(routeConfig);
  }

  // This test is a little subtle. Here we're confirming that `new Server()`
  // makes its own internal copy of the array of controllers that is passed in
  // as the second argument. The reason we do this is that when we pass an array
  // as an argument in Java, we're actually passing in a pointer to the array,
  // which means that both calling space and our `Server` are potentially sharing
  // pointers to the same array. This is dangerous because the `Server` might
  // reasonably assume that no one is going to mess with its array, but the calling
  // space could do so (either naively or maliciously) in ways that will break things.
  // So it's recommended best practice to make a "defensive copy" of any array that
  // you are passed as an argument. This test checks (in a simple way) that our `Server`
  // constructor does that.
  @Test
  void copiesControllersArrayDefensively() {
    // Make two mock controllers.
    Controller original = mock(Controller.class);
    Controller replacement = mock(Controller.class);
    // Create an array that contains just the first controller (`original`).
    Controller[] controllers = {original};
    // Construct a server, handing it the array with just `original`.
    Server server = new Server(mongoClient, controllers);

    // Replace `original` with `replacement` in our version of `controllers`.
    // If `Server.new()` didn't make a defensive copy of `controllers`, we would
    // actually modify the array _inside_ `Server`, which would be at best confusing.
    controllers[0] = replacement;

    // Configure the routes
    RoutesConfig routes = mock(RoutesConfig.class);
    server.configRoutes(routes);

    // Verify that the `original` controller had its routes configured,
    // but the `replacement` controller did _not_ have its routes configured.
    // If we'd failed to make a defensive copy, we would have configured routes
    // for `replacement` and not `original`.
    verify(original).addRoutes(routes);
    verify(replacement, never()).addRoutes(any());
  }
}

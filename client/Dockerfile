# DockerScout in VSCode may flag the `node` and `caddy` images below as
# having vulnerabilities. We really don't need to worry about the
# `node` image since it is just used to build our client JS/TS/Angular
# code and then discarded after the build happens.
#
# The `caddy` image deserves a little more care since it will actually
# be running and providing the reverse proxy for our deployed app. Thus
# I've added the `apk upgrade` line there to pull in any security patches.
# That will probably slow down deployment slightly, but hopefully not be
# a huge deal.

# Build the client files in a build stage
FROM node:26-alpine as ngbuild

WORKDIR /client

# Install npm dependencies
COPY package*.json /client/
RUN CYPRESS_INSTALL_BINARY=0 npm ci

# Build the Angular project
COPY . /client
RUN npm run docker-build


# Build the production web server and client container
# Caddy is a web server with automatic HTTPS
FROM caddy:2
# Upgrade Alpine packages in case there are security patches
RUN apk upgrade --no-cache
# Copy the client files from the build stage
COPY --from=ngbuild /client/dist/client/browser /srv
# Copy the Caddyfile (configuration for Caddy)
COPY ./Caddyfile /etc/caddy/Caddyfile
# Set default Caddy host
ENV CADDY_HOST localhost

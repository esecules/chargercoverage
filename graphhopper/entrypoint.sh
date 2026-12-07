#!/bin/bash

# Modify the ownership and permissions on the mounted volume
chown -R 1000:1000 /opt/graphhopper/cache

# Proceed with the application startup
exec "$@"
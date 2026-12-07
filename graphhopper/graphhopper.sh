#! /bin/bash

java $JAVA_OPTS -Ddw.graphhopper.datareader.file="$GRAPHHOPPER_HOME/osm/north-america-latest.osm.pbf" \
  -Ddw.graphhopper.graph.location="$GRAPHHOPPER_HOME/cache" \
  -javaagent:/opt/otel/grafana-opentelemetry-java.jar \
  -jar $GRAPHHOPPER_HOME/graphhopper-web-11.0.jar server $GRAPHHOPPER_HOME/config-example.yml

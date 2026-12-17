FROM eclipse-temurin:25-jdk
ARG VERSION=11.1

LABEL authors="esecules"

RUN apt update && apt install -y wget
RUN mkdir /opt/otel
RUN wget -q -P /opt/otel https://github.com/grafana/grafana-opentelemetry-java/releases/latest/download/grafana-opentelemetry-java.jar

WORKDIR /opt/graphhopper
RUN wget -q -O graphhopper-web.jar "https://github.com/graphhopper/graphhopper/releases/download/${VERSION}/graphhopper-web-${VERSION}.jar"

COPY config-example.yml .
COPY graphhopper.sh .
COPY entrypoint.sh .
COPY custom_models/ ./custom_models/
RUN chmod +x graphhopper.sh
RUN chmod +x entrypoint.sh
ENV GRAPHHOPPER_HOME=/opt/graphhopper



ENTRYPOINT ["./entrypoint.sh"]
CMD ["./graphhopper.sh"]
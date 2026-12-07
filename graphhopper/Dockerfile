FROM eclipse-temurin:25-jdk
LABEL authors="esecules"

RUN apt update && apt install -y wget
RUN mkdir /opt/otel
RUN wget -P /opt/otel https://github.com/grafana/grafana-opentelemetry-java/releases/latest/download/grafana-opentelemetry-java.jar
RUN apt remove -y wget && apt autoremove -y --purge && apt clean

RUN mkdir /opt/graphhopper
COPY graphhopper-web-11.0.jar /opt/graphhopper
COPY config-example.yml /opt/graphhopper
COPY graphhopper.sh /opt/graphhopper
COPY entrypoint.sh /opt/graphhopper
RUN chmod +x /opt/graphhopper/graphhopper.sh
RUN chmod +x /opt/graphhopper/entrypoint.sh
ENV GRAPHHOPPER_HOME=/opt/graphhopper



ENTRYPOINT ["/opt/graphhopper/entrypoint.sh"]
CMD ["/opt/graphhopper/graphhopper.sh"]
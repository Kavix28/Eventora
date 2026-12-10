FROM maven:3.9.9-eclipse-temurin-21-alpine AS build
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn package -DskipTests -B

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S eventora && adduser -S eventora -G eventora && mkdir -p /app/uploads && chown -R eventora:eventora /app
COPY --from=build /app/target/*.jar app.jar
USER eventora
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]

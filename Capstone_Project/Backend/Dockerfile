# Multi-stage Dockerfile reusable for all Spring Boot microservices + api-gateway
FROM maven:3.9.9-eclipse-temurin-21 AS build
ARG SERVICE
WORKDIR /app
COPY pom.xml ./
COPY sms-common ./sms-common
COPY api-gateway ./api-gateway
COPY auth-service ./auth-service
COPY student-service ./student-service
COPY faculty-service ./faculty-service
COPY course-service ./course-service
COPY attendance-service ./attendance-service
COPY result-service ./result-service
RUN mvn -B -DskipTests -pl ${SERVICE} -am package

FROM eclipse-temurin:21-jre-alpine
ARG SERVICE
WORKDIR /app
COPY --from=build /app/${SERVICE}/target/${SERVICE}-1.0.0.jar app.jar
ENTRYPOINT ["java", "-jar", "/app/app.jar"]

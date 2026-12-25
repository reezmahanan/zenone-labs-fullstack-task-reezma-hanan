# ---- Build stage ----
FROM eclipse-temurin:17-jdk-alpine AS build
WORKDIR /app

# Copy Maven wrapper and pom first for dependency layer caching
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw dependency:go-offline -B

# Copy source and package application
COPY src/ src/
RUN ./mvnw package -DskipTests -B

# ---- Runtime stage ----
FROM eclipse-temurin:17-jre-alpine AS runtime
WORKDIR /app

# Run as non-root user for security
RUN addgroup -S taskflow && adduser -S taskflow -G taskflow
COPY --from=build /app/target/*.jar app.jar
RUN chown taskflow:taskflow app.jar
USER taskflow

EXPOSE 8080
ENV PORT=8080

ENTRYPOINT ["sh", "-c", "exec java -Dserver.port=${PORT} -jar app.jar"]

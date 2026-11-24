# ==============================================================================
# Scan&Go Backend API Gateway - Production Multi-Stage Dockerfile
# Air University Islamabad CS FYP 2026
# Base OS: Node.js 20 LTS Alpine (Optimized for minimal attack surface & small size)
# ==============================================================================

# Stage 1: Build & Dependencies
FROM node:20-alpine AS dependencies

WORKDIR /usr/src/app

# Install build dependencies if needed (e.g. python3/make for native modules)
RUN apk add --no-cache libc6-compat

# Copy package descriptors
COPY package*.json ./

# Install production dependencies only with clean npm ci
RUN npm ci --only=production && npm cache clean --force

# Stage 2: Production Runtime
FROM node:20-alpine AS runner

WORKDIR /usr/src/app

# Set production environment variables
ENV NODE_ENV=production \
    PORT=5000 \
    API_PREFIX=/api/v1

# Install dumb-init or curl for healthchecks
RUN apk add --no-cache curl dumb-init

# Create non-root user and group for security compliance
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs

# Copy node_modules from dependencies stage
COPY --from=dependencies --chown=nodejs:nodejs /usr/src/app/node_modules ./node_modules

# Copy application source code
COPY --chown=nodejs:nodejs . .

# Remove unnecessary files and tests from production image
RUN rm -rf tests .env .env.example

# Set user context to non-root user
USER nodejs

# Expose internal API Gateway port
EXPOSE 5000

# Container Healthcheck (pings /api/v1/health every 30s)
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:${PORT}${API_PREFIX}/health || exit 1

# Launch server with dumb-init to properly handle PID 1 signals (SIGTERM/SIGINT)
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]

# ==========================================
# Stage 1: Build the frontend & server (Node environment)
# ==========================================
FROM node:22-slim AS frontend-builder
WORKDIR /app

# 1) Dependencies: this layer is cached and only re-runs when package.json / package-lock.json change
COPY package.json package-lock.json ./
RUN npm config set fetch-retry-maxtimeout 300000 && \
    npm ci --ignore-scripts --no-audit --no-fund

# 2) Source code: a code change only re-runs the build below, not the install above
COPY . .
RUN npm run build:prod

# Keep only runtime packages for the final image
RUN npm prune --omit=dev --ignore-scripts


# ==========================================
# Stage 2: Final runtime image (Python environment)
# ==========================================
FROM python:3.12-slim
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    ffmpeg \
    libstdc++6 \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=frontend-builder /usr/local/bin/node /usr/local/bin/
RUN mkdir -p /app/dist /app/node_modules /app/backend

# Python packages: cached, only re-installed when requirements.txt changes
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir --break-system-packages \
    --retries 10 \
    --timeout 120 \
    -r backend/requirements.txt

COPY backend ./backend

# Built frontend + runtime node packages (changes here don't re-run pip)
COPY --from=frontend-builder /app/node_modules ./node_modules
COPY --from=frontend-builder /app/package.json ./
COPY --from=frontend-builder /app/dist ./dist

# Bake admin static assets into the image (nginx + Node serve from this path)
ENV DJANGO_SECRET_KEY=build-time-collectstatic-key
RUN cd backend && python3 manage.py collectstatic --noinput

COPY entrypoint.sh ./
RUN sed -i '1s/^\xEF\xBB\xBF//' entrypoint.sh && \
    sed -i 's/\r$//' entrypoint.sh && \
    chmod +x entrypoint.sh

ENV NODE_ENV=production
ENV PORT=3300
ENV DJANGO_PORT=8800
ENV PYTHONUNBUFFERED=1

EXPOSE 3300
EXPOSE 8800

ENTRYPOINT ["/bin/sh", "./entrypoint.sh"]
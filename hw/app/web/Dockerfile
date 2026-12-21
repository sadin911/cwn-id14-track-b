FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY . .
ARG GIT_COMMIT=dev
ENV GIT_COMMIT=$GIT_COMMIT NEXT_TELEMETRY_DISABLED=1
RUN npm run build
EXPOSE 3430
CMD ["npm", "start"]

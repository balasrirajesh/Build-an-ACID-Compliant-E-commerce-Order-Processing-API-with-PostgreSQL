FROM node:20-slim

WORKDIR /usr/src/app

# Install OpenSSL if needed, though node:20 usually has it.
# We also update apt-get just in case.
RUN apt-get update -y && apt-get install -y openssl

COPY package*.json ./

RUN npm install

COPY . .

# Generate Prisma Client
RUN npx prisma generate

RUN npm run build

EXPOSE 8080

CMD [ "npm", "start" ]

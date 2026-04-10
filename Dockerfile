FROM node:20-slim

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# We skip the build check here to avoid Node 18 host issues, 
# but it will be run inside the container which has Node 20.
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]

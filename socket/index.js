const http = require("http");
const { Server } = require("socket.io");
const dotenv = require("dotenv");
const uuid = require("uuid").v4;

dotenv.config();

const server = http.createServer();

const io = new Server(server, {
  cors: { origin: "*" },
});

const waitingQueue = [];
const activePairs = new Map();

io.on("connection", (socket) => {
  //console.log("A user connected with id: ", socket.id);

  if (waitingQueue.includes(socket.id)) return;
  socket.on("start", () => {
    if (waitingQueue.length > 0) {
      const partner = waitingQueue.shift();
      const roomId = uuid();
      activePairs.set(socket.id, partner);
      activePairs.set(partner, socket.id);
      socket.emit("matched", { roomId });
      socket.to(partner).emit("matched", { roomId });
    } else {
      waitingQueue.push(socket.id);
      socket.emit("waiting");
    }
  });

  socket.on("next", () => {
    handleLeave(socket.id);
  });

  socket.on("disconnect", () => {
    handleLeave(socket.id);
  });

  function handleLeave(id) {
    // Remove from waiting queue if present
    const index = waitingQueue.indexOf(id);
    if (index !== -1) {
      waitingQueue.splice(index, 1);
    }
    const partner = activePairs.get(id);
    if (partner) {
      io.to(partner).emit("partner_left");
      activePairs.delete(id);
      activePairs.delete(partner);
    }
  }
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server is started at http://localhost:${PORT}`);
});

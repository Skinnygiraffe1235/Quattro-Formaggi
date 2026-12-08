const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const osc = require("osc");

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

app.use(express.static(__dirname));

const udpPort = new osc.UDPPort({
  localAddress: "127.0.0.1",
  localPort: 57121,
  remoteAddress: "127.0.0.1",
  remotePort: 57120
});

const PING_INTERVAL_MS = 2000;
const ENGINE_TIMEOUT_MS = 5000;

let engineAlive = false;
let lastEngineReply = 0;

function setEngineAlive(alive) {
  if (alive === engineAlive) return;
  engineAlive = alive;
  console.log(alive ? "SuperCollider engine ready" : "SuperCollider engine not responding");
  io.emit("engineStatus", { ready: alive });
}

udpPort.on("message", (msg) => {
  if (msg.address === "/engineReady") {
    lastEngineReply = Date.now();
    setEngineAlive(true);
  }
});

udpPort.on("error", (err) => {
  if (err.code === "ECONNREFUSED" || /ECONNREFUSED/.test(err.message)) return;
  console.error("OSC error:", err.message);
});

udpPort.on("ready", () => {
  setInterval(() => {
    udpPort.send({ address: "/ping", args: [] });

    if (engineAlive && Date.now() - lastEngineReply > ENGINE_TIMEOUT_MS) {
      setEngineAlive(false);
    }
  }, PING_INTERVAL_MS);
});

udpPort.open();

io.on("connection", (socket) => {
  console.log("Browser connected");
  socket.emit("engineStatus", { ready: engineAlive });

  socket.on("control", (data) => {
    udpPort.send({
      address: "/control",
      args: [
        String(data.name),
        Number(data.value)
      ]
    });
  });

  socket.on("preset", (data) => {
    udpPort.send({
      address: "/preset",
      args: [
        String(data.instrument),
        String(data.name),
        Number(data.value)
      ]
    });
  });

  socket.on("playNote", (data) => {
    udpPort.send({
      address: "/playNote",
      args: [
        Number(data.note),
        Number(data.velocity),
        Number(data.amp),
        String(data.instrument)
      ]
    });
  });

  socket.on("stopNote", (data) => {
    udpPort.send({
      address: "/stopNote",
      args: [
        Number(data.note),
        String(data.instrument)
      ]
    });
  });
});

server.listen(3000, () => {
  console.log("Open http://localhost:3000");
});
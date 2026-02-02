import express from "express";
import type { Request, Response } from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import "dotenv/config";

const app = express();
const corsOptions = {
  origin: process.env.CLIENT_URL,
  credentials: true,
};
app.use(cors(corsOptions));
app.use(express.json());

app.use((req, res, next) => {
  console.log("HTTP REQUEST:", req.method, req.url);
  next();
});

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: [`${process.env.CLIENT_URL}`], // later Vercel URL
    credentials: true,
  },
});

// SOCKET CONNECTION
io.on("connection", (socket) => {
  console.log("Connected: socket.id", socket.id);
  //in the frontend as soon as the user gets connected to websocket (socket.on("connect", callbackfn)) and he emits join event with userId as payload.
  socket.on("join", (userId: string) => {
    console.log("roomId and userId >>", userId);
    // every connected user has a room
    // if user A wants to connect with User B he just needs to emit an event to room with the id of user B
    socket.join(userId); // user-specific room
  });

  socket.on("disconnect", () => {
    console.log("Disconnected:", socket.id);
  });
});

// EXPOSE SOCKET TO ROUTES
app.set("io", io);



// HTTP ROUTE
// in the front end this api end point is called with notification data and receiver's userId as payload when a user performs any task such as comment, like or follow.
app.post(`/notify/insert-notification`, (req: Request, res: Response) => {
  const { receiverId, notification } = req.body;
  console.log("EMIT notification", notification.id);

  // The server emits a notification event to a specific connected user (receiverId) and sends the notification data as payload.
  io.to(receiverId).emit("notification", notification);
  res.json({ success: true });
});

app.post(`/notify/delete-notification`, (req: Request, res: Response) => {
  const { receiverId, notificationId } = req.body;
  console.log("EMIT delete-notification", notificationId);

  io.to(receiverId).emit("delete-notification", notificationId);
  res.json({ success: true });
});

httpServer.listen(process.env.PORT || 4000, () => {
  console.log(`Socket server running on ${process.env.PORT}`);
});

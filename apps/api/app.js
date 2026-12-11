import express from "express";

const app = express();

app.get("/", (req, res) => res.send("hello world"));

app.listen(PORT, (error) => {
  if (error) throw error;
  console.log(`App listening on port ${PORT}`);
});

require("dotenv").config();
const express = require("express");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const app = express();
const port = process.env.PORT || 5000;
const cors = require("cors");

app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_NAME}:${process.env.DB_PASS}@cluster0.nqyrr.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    const movieCollection = client.db("movieBD").collection("movies");
    const favoriteMoviesCollection = client
      .db("movieBD")
      .collection("favoriteMovies");

    app.get("/movies", async (req, res) => {
      // eta search er jonno
      const { searchParams } = req.query;
      let option = {};
      if (searchParams) {
        option = { title: { $regex: searchParams, $options: "i" } }; //$options :"i" holo upperCase and lowerCase ke handle korar jonno
      }
      // uporer ekhane {item: searchParams} dirrect boshano jay, tobe eta shudu oi item gulokei search kore anbe jegulo shudu matro search er word er shathe mil khabe,
      // ar {item:{$regex:searchParams, $options:"i"}} evabe lekhle halka title mil holei search result hishabe diye dibe
      const cursor = movieCollection.find(option);
      const result = await cursor.toArray();
      res.send(result);
    });
    app.get("/movies/:id", async (req, res) => {
      let id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await movieCollection.findOne(query);
      res.send(result);
    });
    app.post("/movies", async (req, res) => {
      let movie = req.body;
      console.log(movie);
      let result = await movieCollection.insertOne(movie);
      res.send(result);
    });
    app.put("/movies/:id", async (req, res) => {
      let id = req.params.id;
      let movie = req.body;
      let filter = { _id: new ObjectId(id) };
      const option = { upsert: true };
      const updateMovie = {
        $set: {
          poster: movie.poster,
          title: movie.title,
          genres: movie.genres,
          duration: movie.duration,
          release: movie.release,
          rating: movie.rating,
          summary: movie.summary,
        },
      };
      const result = await movieCollection.updateOne(
        filter,
        updateMovie,
        option
      );
      res.send(result);
    });
    app.delete("/movies/:id", async (req, res) => {
      let id = req.params.id;
      console.log("delete", id);
      const query = { _id: new ObjectId(id) };
      const result = await movieCollection.deleteOne(query);
      res.send(result);
    });

    app.post("/favorites", async (req, res) => {
      const { email, movie } = req.body; 
      try {
        const existingFavorite = await favoriteMoviesCollection.findOne({
          email,
          "movie._id": movie._id,
        });
        if (existingFavorite) {
          return res
            .status(400)
            .send({ message: "Movie already in favorites" });
        }
        const result = await favoriteMoviesCollection.insertOne({
          email,
          movie,
        });
        res.status(200).send({ message: "Movie added to favorites", result });
      } catch (error) {
        res.status(500).send({ message: "Error adding to favorites", error });
      }
    });
    app.get("/favorites/:email", async (req, res) => {
      const email = req.params.email;
      try {
        const favorites = await favoriteMoviesCollection
          .find({ email })
          .toArray();
        res.status(200).send(favorites);
      } catch (error) {
        res.status(500).send({ message: "Error fetching favorites", error });
      }
    });
    app.delete("/favorites", async (req, res) => {
      const { email, movieId } = req.body;
      try {
        const result = await favoriteMoviesCollection.deleteOne({
          email,
          "movie._id": movieId,
        });
        res
          .status(200)
          .send({ message: "Movie removed from favorites", result });
      } catch (error) {
        res
          .status(500)
          .send({ message: "Error removing from favorites", error });
      }
    });

    // await client.connect();
    // await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // await client.close();
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});

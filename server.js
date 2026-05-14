const express = require("express");
const cors = require("cors");
const axios = require("axios");

const app = express();
app.use(cors());

const PORT = process.env.PORT || 4000;

// 🔑 TUA API KEY (já incluída)
const API_KEY = "BHbSnJssY8kqY2AjLqqTmA3rx8DEZmGnBjvR_LcSO2LVvt2IjNrqbF1qUcjlkAg_MIemFDp6r-CWULvIHJh9z04";
const API_URL = "https://v3.football.api-sports.io/fixtures";

// 🧠 CACHE INTELIGENTE
let cache = {
  data: null,
  timestamp: 0,
  date: null
};

const CACHE_TIME = 10 * 60 * 1000; // 10 min

// 🟢 FALLBACK (nunca vazio)
const fallbackResponse = {
  response: [
    {
      fixture: { id: 1 },
      teams: {
        home: { name: "Queens FC" },
        away: { name: "Arena United" }
      },
      goals: { home: 0, away: 0 }
    }
  ]
};

// 🟢 VALIDAÇÃO
function isValid(data) {
  return data && Array.isArray(data.response);
}

// 🟢 ROUTE PRINCIPAL
app.get("/fixtures", async (req, res) => {
  const date = req.query.date || new Date().toISOString().split("T")[0];
  const now = Date.now();

  try {
    // ✔ cache válido
    if (
      cache.data &&
      cache.date === date &&
      now - cache.timestamp < CACHE_TIME
    ) {
      return res.json(cache.data);
    }

    const response = await axios.get(API_URL, {
      params: { date },
      headers: {
        "x-apisports-key": API_KEY
      },
      timeout: 8000
    });

    const data = response.data;

    // ❌ API falhou ou limite
    if (!isValid(data) || data.errors) {
      console.log("⚠️ fallback ativado (API limit/error)");
      return res.json(cache.data || fallbackResponse);
    }

    // 🧠 atualizar cache
    cache = {
      data,
      timestamp: now,
      date
    };

    res.json(data);

  } catch (err) {
    console.log("❌ API OFFLINE → fallback usado");
    res.json(cache.data || fallbackResponse);
  }
});

// 🟢 HEALTH CHECK
app.get("/", (req, res) => {
  res.json({
    status: "🔥 QUEENS ARENA PRO BACKEND ONLINE",
    cache: !!cache.data
  });
});

// 🟢 START SERVER
app.listen(PORT, () => {
  console.log(`🔥 LIVE PRO SERVER RUNNING http://localhost:${PORT}`);
});
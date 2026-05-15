const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const { initDB } = require('./db');
const leaguesRouter = require('./routes/leagues');
const teamsRouter = require('./routes/teams');
const playersRouter = require('./routes/players');
const playerHistoryRouter = require('./routes/playerHistory');
const teamLeagueHistoryRouter = require('./routes/teamLeagueHistory');
const coachesRouter = require('./routes/coaches');
const coachLeagueHistoryRouter = require('./routes/coachLeagueHistory');
const weeklyHighlightsRouter = require('./routes/weeklyHighlights');
const leagueAwardsRouter = require('./routes/leagueAwards');
const importRouter = require('./routes/import');
const dashboardRouter = require('./routes/dashboard');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/leagues', leaguesRouter);
app.use('/api/teams', teamsRouter);
app.use('/api/players', playersRouter);
app.use('/api/players/:id/history', playerHistoryRouter);
app.use('/api/teams/:id/leagues', teamLeagueHistoryRouter);
app.use('/api/coaches', coachesRouter);
app.use('/api/coaches/:id/history', coachLeagueHistoryRouter);
app.use('/api', weeklyHighlightsRouter);
app.use('/api', leagueAwardsRouter);
app.use('/api/import', (req, res, next) => {
  req.setTimeout(10 * 60 * 1000);
  res.setTimeout(10 * 60 * 1000);
  next();
});
app.use('/api/import', importRouter);
app.use('/api/dashboard', dashboardRouter);
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

initDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Server running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });

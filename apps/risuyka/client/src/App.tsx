import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import HomePage from './pages/HomePage';
import GamePage from './pages/GamePage';
import { metrikaHit } from './utils/metrika';

// Базовый путь: game.bukwosha.ru/risuika/
const BASENAME = '/risuika';

/**
 * Метрика в SPA: весь сайт — один документ, поэтому каждый переход
 * (меню → режим → меню) отправляем как «hit» — владелец видит,
 * в какие режимы играют. Вне домена сайта счётчик не активен.
 */
function MetrikaHits() {
  const { pathname } = useLocation();

  useEffect(() => {
    metrikaHit(pathname);
  }, [pathname]);

  return null;
}

function App() {
  return (
    <BrowserRouter basename={BASENAME}>
      <MetrikaHits />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/play/:mode" element={<GamePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

import { useEffect } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import FriendsPage from './pages/FriendsPage';
import HomePage from './pages/HomePage';
import GamePage from './pages/GamePage';
import StudioPage from './pages/StudioPage';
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

/**
 * Ссылка для друзей: /risuika/?room=КОД. Открываем экран друзей
 * и передаём код дальше — маршруты через query работают даже там,
 * где хостинг не умеет SPA-fallback.
 */
function RoomLinkRedirect() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.pathname !== '/') return;
    const room = new URLSearchParams(location.search).get('room');
    if (!room) return;
    const clean = room.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length < 6) return;
    navigate(`/friends?room=${clean}`, { replace: true });
  }, [location.pathname, location.search, navigate]);

  return null;
}

function App() {
  return (
    <BrowserRouter basename={BASENAME}>
      <MetrikaHits />
      <RoomLinkRedirect />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/friends" element={<FriendsPage />} />
        <Route path="/play/free" element={<StudioPage />} />
        <Route path="/play/:mode" element={<GamePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

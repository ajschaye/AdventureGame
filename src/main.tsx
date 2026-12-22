import '@fontsource-variable/fredoka';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './styles/base.css';
import './styles/board.css';
import './styles/screens.css';

createRoot(document.getElementById('root')!).render(<App />);

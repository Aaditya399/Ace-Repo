import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import PhotoRoomPreview from './scene/photo-room/PhotoRoomPreview.tsx';
import './index.css';

// New room is built chunk by chunk behind ?room=photo until it replaces the current one.
const showNewRoom = new URLSearchParams(window.location.search).get('room') === 'photo';

createRoot(document.getElementById('root')!).render(showNewRoom ? <PhotoRoomPreview /> : <App />);

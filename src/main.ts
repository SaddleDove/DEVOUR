import { App } from './core/app';
import { TitleScene } from './scenes/title';

const canvas = document.getElementById('screen') as HTMLCanvasElement;
const app = new App(canvas);

// The canvas is the only surface: no DOM chrome, no cursor, no overlays.
canvas.focus();
canvas.addEventListener('click', () => canvas.focus());
window.addEventListener('pointerdown', () => canvas.focus());

app.push(new TitleScene());
app.run();

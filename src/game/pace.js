// O ritmo do desenho no computador.
//
// Lá a fazenda ocupa a janela inteira e há de tudo: monitores que pedem 144 desenhos por segundo,
// placas fracas e navegadores sem aceleração gráfica, em que o processador pinta cada ponto. Aqui
// fica o que mede a folga da máquina e decide a definição e a pausa entre os desenhos.
// No celular nada disto é usado (veja watchSpeed em farm.js).

/** Tela de toque: celular e tablet. */
export const TOUCH = !!globalThis.matchMedia?.("(pointer: coarse)").matches;

// Definição em cada nível de lentidão. Menos que isto deixa a imagem feia e quase não alivia.
const DETAILS = [1, 0.88, 0.76];
const MIN_GAP_MS = 7.5;              // monitor de 120 Hz desenha todo quadro; o de 60 Hz, um por vez, sem sobra
const SLOW_MS = 21.5;                // média entre quadros acima disto já se percebe (60 Hz são 16,7)
const FRAMES = 30, WINDOW_MS = 1500; // uma medida termina no que vier primeiro
const FEWEST = 5, SLOW_WINDOWS = 2;  // quadros que bastam em uma medida, e quantas lentas seguidas
/** Com pouca bateria, o navegador pode segurar tudo em 30 quadros por segundo, todos iguais. */
const heldAt30 = gaps => { const sorted = [...gaps].sort((a, b) => a - b), at = part => sorted[Math.floor((sorted.length - 1) * part)]; return at(0.1) > 31 && at(0.9) < 36; };

export class Pace {
  constructor() {
    this.level = 0;
    this.cost = 0;       // tempo médio de um desenho, em milissegundos
    this.average = null; // última média entre quadros
    this.last = null;
    this.gaps = [];
    this.slow = 0;
    this.floor = 0;      // nível em que começou
    this.held = false;   // o navegador está segurando os quadros
  }

  get detail() { return DETAILS[this.level]; }

  /** Sem aceleração gráfica já começa leve, sem esperar os trancos. */
  startLight() { this.floor = 1; this.level = Math.max(this.level, this.floor); }

  /** Cedo demais para outro desenho? */
  early(now, paintedAt) { return now - paintedAt < MIN_GAP_MS; }

  /** Quanto durou um desenho. */
  painted(ms) { this.cost += (ms - this.cost) * 0.2; }

  /** Pausa entre desenhos quando ninguém espera por eles: sobra metade do tempo para os toques. */
  rest(wanted) {
    // Com placa de vídeo, o custo não está no desenho em si, e sim no atraso dos quadros.
    const lag = !this.held && this.average > SLOW_MS ? this.average : 0;
    return wanted && Math.max(wanted, this.cost * 2, lag * 2);
  }

  /** Chamado a cada quadro do navegador, com ou sem desenho. Devolve true quando a definição mudou. */
  frame(now) {
    const gap = now - this.last, known = this.last !== null;
    this.last = now;
    // Outra aba ou o computador dormindo não contam.
    if (!known || gap > 1000) { this.gaps = []; return false; }
    this.gaps.push(gap);
    const { gaps } = this, total = gaps.reduce((sum, value) => sum + value, 0);
    if (gaps.length < FRAMES && (total < WINDOW_MS || gaps.length < FEWEST)) return false;
    this.gaps = [];
    this.average = total / gaps.length;
    const at30 = heldAt30(gaps);
    if (!at30) this.held = false;
    this.slow = this.average > SLOW_MS && !this.held ? this.slow + 1 : 0;
    if (this.slow < SLOW_WINDOWS) return false;
    this.slow = 0;
    if (this.level < DETAILS.length - 1) { this.level++; return true; }
    // Nem com menos pontos saiu dos 30 exatos: é o navegador que segura, e a definição volta.
    if (!at30) return false;
    this.held = true;
    this.level = this.floor;
    return this.floor < DETAILS.length - 1;
  }
}

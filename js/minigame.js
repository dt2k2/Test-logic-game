// Game Configuration
const GRID_SIZE = 5;
const TILE_SIZE = 80;
const PLAYER_START = { x: 0, y: 0 };
const GOAL_POS = { x: 4, y: 4 };

// Tile types: define which directions have paths
// Paths: UP, RIGHT, DOWN, LEFT (stored as bits)
const TILE_TYPES = {
    'straight-h': [0, 1, 0, 1],      // Left-Right
    'straight-v': [1, 0, 1, 0],      // Up-Down
    'corner-ne': [1, 1, 0, 0],       // Up-Right
    'corner-nw': [1, 0, 0, 1],       // Up-Left
    'corner-se': [0, 1, 1, 0],       // Right-Down
    'corner-sw': [0, 0, 1, 1],       // Down-Left
    'tee-n': [1, 1, 1, 0],           // Up, Right, Down
    'tee-e': [0, 1, 1, 1],           // Right, Down, Left
    'tee-s': [1, 0, 1, 1],           // Down, Left, Up
    'tee-w': [1, 1, 0, 1],           // Up, Right, Left
    'cross': [1, 1, 1, 1],           // All directions
};

const DIRECTIONS = {
    UP: { y: -1, x: 0, index: 0, opposite: 2 },
    RIGHT: { y: 0, x: 1, index: 1, opposite: 3 },
    DOWN: { y: 1, x: 0, index: 2, opposite: 0 },
    LEFT: { y: 0, x: -1, index: 3, opposite: 1 }
};

class Game {
    constructor() {
        this.grid = [];
        this.playerPos = { ...PLAYER_START };
        this.gameBoard = document.getElementById('gameBoard');
        this.resetBtn = document.getElementById('resetBtn');
        this.winModal = document.getElementById('winModal');
        
        this.resetBtn.addEventListener('click', () => this.reset());
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        
        this.init();
    }

    init() {
        this.generateMap();
        this.render();
    }

    generateMap() {
        this.grid = [];
        
        // Create a predefined map with rotatable tiles
        const mapLayout = [
            ['straight-v', 'corner-se', 'straight-h', 'corner-sw', 'straight-v'],
            ['straight-v', 'cross', 'corner-ne', 'cross', 'straight-v'],
            ['corner-ne', 'corner-sw', 'straight-v', 'corner-ne', 'corner-sw'],
            ['straight-h', 'corner-ne', 'tee-e', 'corner-sw', 'straight-h'],
            ['corner-se', 'straight-v', 'corner-se', 'straight-v', 'corner-ne']
        ];

        for (let y = 0; y < GRID_SIZE; y++) {
            this.grid[y] = [];
            for (let x = 0; x < GRID_SIZE; x++) {
                const tileType = mapLayout[y][x];
                const paths = TILE_TYPES[tileType];
                
                this.grid[y][x] = {
                    type: tileType,
                    paths: [...paths],
                    x: x,
                    y: y,
                    rotatable: true,
                    isGoal: x === GOAL_POS.x && y === GOAL_POS.y
                };
            }
        }
    }

    handleKeyPress(e) {
        const key = e.key.toUpperCase();
        let direction = null;

        if (key === 'W') direction = DIRECTIONS.UP;
        else if (key === 'A') direction = DIRECTIONS.LEFT;
        else if (key === 'S') direction = DIRECTIONS.DOWN;
        else if (key === 'D') direction = DIRECTIONS.RIGHT;

        if (direction) {
            e.preventDefault();
            this.movePlayer(direction);
        }
    }

    movePlayer(direction) {
        const currentTile = this.grid[this.playerPos.y][this.playerPos.x];
        
        // Check if current tile has path in the direction
        if (!currentTile.paths[direction.index]) {
            return; // Can't move in this direction
        }

        const newX = this.playerPos.x + direction.x;
        const newY = this.playerPos.y + direction.y;

        // Check bounds
        if (newX < 0 || newX >= GRID_SIZE || newY < 0 || newY >= GRID_SIZE) {
            return;
        }

        const nextTile = this.grid[newY][newX];

        // Check if next tile has path in the opposite direction
        if (!nextTile.paths[direction.opposite]) {
            return; // No path from the other side
        }

        // Move player
        this.playerPos = { x: newX, y: newY };
        this.updatePositionDisplay();
        this.render();

        // Check if reached goal
        if (this.playerPos.x === GOAL_POS.x && this.playerPos.y === GOAL_POS.y) {
            this.showWinScreen();
        }
    }

    rotateTile(x, y) {
        const tile = this.grid[y][x];
        if (!tile.rotatable) return;

        // Rotate: [UP, RIGHT, DOWN, LEFT] -> [LEFT, UP, RIGHT, DOWN]
        const paths = tile.paths;
        tile.paths = [paths[3], paths[0], paths[1], paths[2]];
        
        this.render();
    }

    updatePositionDisplay() {
        document.getElementById('position-display').textContent = 
            `X: ${this.playerPos.x}, Y: ${this.playerPos.y}`;
    }

    showWinScreen() {
        this.winModal.classList.remove('hidden');
    }

    render() {
        this.gameBoard.innerHTML = '';

        for (let y = 0; y < GRID_SIZE; y++) {
            for (let x = 0; x < GRID_SIZE; x++) {
                const tile = this.grid[y][x];
                const tileEl = this.createTileElement(tile);
                this.gameBoard.appendChild(tileEl);
            }
        }

        // Add player overlay
        const playerIndex = this.playerPos.y * GRID_SIZE + this.playerPos.x;
        const playerTile = this.gameBoard.children[playerIndex];
        
        if (playerTile) {
            const playerEl = document.createElement('div');
            playerEl.className = 'player';
            playerTile.appendChild(playerEl);
        }
    }

    createTileElement(tile) {
        const tileEl = document.createElement('div');
        tileEl.className = 'tile';
        
        if (tile.isGoal) {
            tileEl.classList.add('goal');
        }
        
        if (tile.rotatable) {
            tileEl.classList.add('rotatable');
            tileEl.addEventListener('click', () => {
                this.rotateTile(tile.x, tile.y);
            });
        }

        // Draw SVG paths
        const svg = this.createSVG(tile);
        tileEl.appendChild(svg);

        return tileEl;
    }

    createSVG(tile) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 100 100');
        svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

        // Draw background - game-style tile
        const bg = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
        gradient.setAttribute('id', `grad-${tile.x}-${tile.y}`);
        gradient.setAttribute('x1', '0%');
        gradient.setAttribute('y1', '0%');
        gradient.setAttribute('x2', '100%');
        gradient.setAttribute('y2', '100%');
        
        const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stop1.setAttribute('offset', '0%');
        stop1.setAttribute('stop-color', '#4a5f7f');
        
        const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stop2.setAttribute('offset', '100%');
        stop2.setAttribute('stop-color', '#2c3e50');
        
        gradient.appendChild(stop1);
        gradient.appendChild(stop2);
        bg.appendChild(gradient);
        svg.appendChild(bg);

        // Main background
        const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        bgRect.setAttribute('width', '100');
        bgRect.setAttribute('height', '100');
        bgRect.setAttribute('fill', `url(#grad-${tile.x}-${tile.y})`);
        bgRect.setAttribute('stroke', '#d4b896');
        bgRect.setAttribute('stroke-width', '2');
        svg.appendChild(bgRect);

        // Draw paths based on tile configuration
        const paths = tile.paths;
        const centerX = 50, centerY = 50;
        const pathLength = 35;
        const pathWidth = 14;
        const pathColor = '#e8d4b8';
        const pathStroke = '#9d7e5d';

        // UP
        if (paths[0]) {
            const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            line.setAttribute('x', centerX - pathWidth / 2);
            line.setAttribute('y', centerY - pathLength);
            line.setAttribute('width', pathWidth);
            line.setAttribute('height', pathLength);
            line.setAttribute('fill', pathColor);
            line.setAttribute('stroke', pathStroke);
            line.setAttribute('stroke-width', '1');
            group.appendChild(line);
            svg.appendChild(group);
        }

        // RIGHT
        if (paths[1]) {
            const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            line.setAttribute('x', centerX);
            line.setAttribute('y', centerY - pathWidth / 2);
            line.setAttribute('width', pathLength);
            line.setAttribute('height', pathWidth);
            line.setAttribute('fill', pathColor);
            line.setAttribute('stroke', pathStroke);
            line.setAttribute('stroke-width', '1');
            group.appendChild(line);
            svg.appendChild(group);
        }

        // DOWN
        if (paths[2]) {
            const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            line.setAttribute('x', centerX - pathWidth / 2);
            line.setAttribute('y', centerY);
            line.setAttribute('width', pathWidth);
            line.setAttribute('height', pathLength);
            line.setAttribute('fill', pathColor);
            line.setAttribute('stroke', pathStroke);
            line.setAttribute('stroke-width', '1');
            group.appendChild(line);
            svg.appendChild(group);
        }

        // LEFT
        if (paths[3]) {
            const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            line.setAttribute('x', centerX - pathLength);
            line.setAttribute('y', centerY - pathWidth / 2);
            line.setAttribute('width', pathLength);
            line.setAttribute('height', pathWidth);
            line.setAttribute('fill', pathColor);
            line.setAttribute('stroke', pathStroke);
            line.setAttribute('stroke-width', '1');
            group.appendChild(line);
            svg.appendChild(group);
        }

        // Center connection circle
        const center = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        center.setAttribute('cx', centerX);
        center.setAttribute('cy', centerY);
        center.setAttribute('r', pathWidth / 2 + 1);
        center.setAttribute('fill', pathColor);
        center.setAttribute('stroke', pathStroke);
        center.setAttribute('stroke-width', '1');
        svg.appendChild(center);

        // Add dashed pattern for visual interest
        const dashes = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dashes.setAttribute('cx', centerX);
        dashes.setAttribute('cy', centerY);
        dashes.setAttribute('r', '25');
        dashes.setAttribute('fill', 'none');
        dashes.setAttribute('stroke', pathStroke);
        dashes.setAttribute('stroke-width', '0.5');
        dashes.setAttribute('stroke-dasharray', '2,2');
        dashes.setAttribute('opacity', '0.3');
        svg.appendChild(dashes);

        return svg;
    }

    reset() {
        this.playerPos = { ...PLAYER_START };
        this.winModal.classList.add('hidden');
        this.generateMap();
        this.updatePositionDisplay();
        this.render();
    }
}

// Start the game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new Game();
});

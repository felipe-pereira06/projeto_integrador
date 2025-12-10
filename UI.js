export class UI {
    constructor(game) {
        this.game = game;
        // referencias elementos HTML criados no index.html
        this.scoreDisplay = document.getElementById('score-display');
        this.livesDisplay = document.getElementById('lives-display');
        this.timeDisplay = document.getElementById('time-display');
    }
    draw(context) {
        //atualiza Pontos
        if (this.scoreDisplay) {
            this.scoreDisplay.innerText = this.game.score;
        }

        // atualiza tempo
        if (this.timeDisplay) {
            this.timeDisplay.innerText = (this.game.time * 0.001).toFixed(1) + 's';
        }

        //atualiza vida (número -> coracoes)
        if (this.livesDisplay) {
            let hearts = '';
            for (let i = 0; i < this.game.lives; i++) 
                {
                hearts += '❤';
            }
            this.livesDisplay.innerText = hearts;
        }
    }
}
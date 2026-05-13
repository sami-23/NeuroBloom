const socket = io();
const canvas = document.getElementById('neuroCanvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// Resize canvas when window size changes
window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
});

const MAX_DEPTH = 4;       // Maximum branching depth to prevent exponential explosion
const MAX_NEURONS = 300;   // Cap total root neurons to keep performance stable

const neurons = [];

function createNeuron(x, y, depth = 0) {
    return { x, y, depth, branches: [] };
}

function branchNeuron(neuron) {
    // Only branch if under the depth limit and not already branched
    if (neuron.depth >= MAX_DEPTH || neuron.branches.length > 0) {
        return;
    }

    const numBranches = Math.floor(Math.random() * 3) + 1; // 1–3 branches
    for (let i = 0; i < numBranches; i++) {
        const angle = Math.random() * 2 * Math.PI;
        const distance = Math.random() * 30 + 10;
        const newX = neuron.x + Math.cos(angle) * distance;
        const newY = neuron.y + Math.sin(angle) * distance;
        const newNeuron = createNeuron(newX, newY, neuron.depth + 1);
        neuron.branches.push(newNeuron);
    }
}

function addNeuron(x, y) {
    // Cap total root neurons to avoid unbounded memory/render cost
    if (neurons.length >= MAX_NEURONS) {
        neurons.shift();
    }
    const newNeuron = createNeuron(x, y, 0);
    neurons.push(newNeuron);
}

canvas.addEventListener('mousemove', (event) => {
    addNeuron(event.clientX, event.clientY);
    socket.emit('mouseMovement', { x: event.clientX, y: event.clientY });
});

// Only remote users' movements come through updateTree (broadcast, not emit)
socket.on('updateTree', (data) => {
    addNeuron(data.x, data.y);
});

function drawNeuron(neuron) {
    // Draw the neuron node
    ctx.beginPath();
    ctx.fillStyle = 'rgba(0, 150, 255, 0.7)';
    ctx.arc(neuron.x, neuron.y, 5, 0, Math.PI * 2);
    ctx.fill();

    // Draw branches as lines
    if (neuron.branches.length > 0) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(0, 200, 255, 0.5)';
        ctx.lineWidth = 2;
        neuron.branches.forEach((branch) => {
            ctx.moveTo(neuron.x, neuron.y);
            ctx.lineTo(branch.x, branch.y);
        });
        ctx.stroke();

        // Recursively draw child branches
        neuron.branches.forEach(drawNeuron);
    }
}

function drawNeurons() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    neurons.forEach(drawNeuron);
}

function branchAll(neuronList) {
    neuronList.forEach((neuron) => {
        branchNeuron(neuron);
        if (neuron.branches.length > 0) {
            branchAll(neuron.branches);
        }
    });
}

setInterval(() => {
    branchAll(neurons);
    drawNeurons();
}, 100);
"""Draw the random network behind the homepage name.

Nodes get heavy-tailed weights, so a few hubs appear, and nearby nodes connect
with a probability that decays with distance. A short random walk from the
largest hub is highlighted. The fixed seed keeps the picture stable.

    python3 scripts/generate_research_network.py
"""
import math
from pathlib import Path

import numpy as np

W, H = 1200, 700
CREAM, ROSE = '#fff4ee', '#eba3b1'
OUT = Path(__file__).resolve().parent.parent / 'assets' / 'images' / 'research-network.svg'


def fmt(x):
    return f'{x:.1f}'


def main():
    rng = np.random.default_rng(11)
    n = 70
    pos = np.c_[rng.uniform(20, W - 20, n), rng.uniform(20, H - 20, n)]
    weight = rng.pareto(1.6, n) + 1
    edges = set()
    for i in range(n):
        for j in range(i + 1, n):
            d = np.hypot(*(pos[i] - pos[j]))
            if rng.random() < min(1, weight[i] * weight[j] * 0.9 * math.exp(-d / 120) / 2.2):
                edges.add((i, j))
    degree = np.zeros(n)
    neighbours = {i: [] for i in range(n)}
    for i, j in edges:
        degree[i] += 1
        degree[j] += 1
        neighbours[i].append(j)
        neighbours[j].append(i)
    walk = [int(np.argmax(degree))]
    for _ in range(9):
        if neighbours[walk[-1]]:
            walk.append(int(rng.choice(neighbours[walk[-1]])))

    body = f'<g stroke="{CREAM}" stroke-opacity=".28" stroke-width="1.1">' + ''.join(
        f'<line x1="{fmt(pos[i, 0])}" y1="{fmt(pos[i, 1])}" x2="{fmt(pos[j, 0])}" y2="{fmt(pos[j, 1])}"/>'
        for i, j in edges) + '</g>'
    points = ' '.join(f'{fmt(pos[k, 0])},{fmt(pos[k, 1])}' for k in walk)
    body += (f'<polyline points="{points}" fill="none" stroke="{ROSE}" '
             'stroke-width="2.6" stroke-linejoin="round"/>')
    body += ''.join(
        f'<circle cx="{fmt(pos[i, 0])}" cy="{fmt(pos[i, 1])}" r="{fmt(2.4 + 1.2 * math.sqrt(degree[i]))}" '
        f'fill="{ROSE if i in walk else CREAM}" fill-opacity="{.95 if i in walk else .6}"/>'
        for i in range(n))
    OUT.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" '
                   f'width="{W}" height="{H}">{body}</svg>\n')
    print(f'Wrote {OUT}')


if __name__ == '__main__':
    main()

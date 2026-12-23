/* A private training room at first light, open on one side to a short running track.
   Uses G.roomKit from world-journey.js at build time (load order does not matter). */
(() => {
'use strict';
const G = window.G = window.G || {};
G.worlds = G.worlds || {};
const PI = Math.PI;

G.worlds.gym = () => G.roomKit.simple('gym', { x0: -7, x1: 16, z0: -19, z1: 19, H: 3.4, wall: '#5a5e64', boxes: [[-5, -3, 2, 1.2, 1.4], [-5, 3, 2, 1.2, 1.4]], w: { spawn: { x: 0, z: 5, yaw: 0 }, anchors: { weights: { x: -3, y: 0, z: -3, yaw: PI / 2 }, track: { x: 11, y: 0, z: 15, yaw: 0 }, trackEnd: { x: 11, y: 0, z: -15, yaw: 0 }, wall: { x: 11, y: 0, z: -12, yaw: 0 }, recovery: { x: -4, y: 0, z: 6, yaw: PI / 2 }, kitchen: { x: 3, y: 0, z: 8, yaw: PI }, sleep: { x: -3, y: 0, z: 10, yaw: PI }, board: { x: 0, y: 0, z: -8, yaw: 0 }, exit: { x: 3, y: 0, z: 16, yaw: PI } } } });
})();

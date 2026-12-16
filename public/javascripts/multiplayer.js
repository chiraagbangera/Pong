/**
 * Pong Server Based Pong Implementation
 * © 2018 Chiraag Bangera.
 * This file contains all the client side Networking code.
 */

var socket = io.connect();
var clientData = {};
var opponentData = {};
var serverData = {};
var CLIENTS = [];
var PLAYERS = [];
var connected = false;
var sessionID;
var pos;
var NAME;
let lastSync = 0;

let scope = angular.element(document.getElementById("view")).scope();

socket.on('connect', CONNECT);
socket.on('disconnect', function () {
	connected = false;
	gameStarted = false;
	sessionID = undefined;
});

socket.on('errorOccured', function (server) {
	console.log(server.message);
	if(!scope){
		scope = angular.element(document.getElementById("view")).scope();
	}
	scope.nameError();
	scope.$apply();
});

socket.on('connected', function (server) {
	console.log(server.message);
	connected = true;
	serverData = { ip: server.ip };
	clientData = { id: server.clientid, ip: server.clientip, name: server.name };
	if(!scope){
		scope = angular.element(document.getElementById("view")).scope();
	}
	scope.showDiscovery();
	scope.$apply();
});

socket.on('update', function (server) {
	console.log(server.message);
	CLIENTS = server.clients;
	PLAYERS = server.players;
	for (let i = 0; i < CLIENTS.length; i++) {
		if (CLIENTS[i].id === clientData.id) {
			CLIENTS.splice(i, 1);
		}
	}
	scope.update();
	scope.$apply();
});

socket.on('play', function (server) {
	opponentData = server.session.p2;
	p1Score = server.session.p1score;
	p2Score = server.session.p2score;
	pos = server.session.pos;
	sessionID = server.session.id;
	if(server.session.p1.id === clientData.id){
		ID = server.session.p1ID;
	}
	else{
		ID = server.session.p2ID;
	}
	console.log("Game Started");
	scope.game();
	scope.$apply();	
});


socket.on('syncClient', function (server) {
	if (server.session.id !== sessionID) {
		return;
	}
	if (p1Score !== server.session.p1score || p2Score !== server.session.p2score) {
		ball = null;
	}
	p1Score = server.session.p1score;
	p2Score = server.session.p2score;
	pos.paddles[1 - ID] = server.session.pos.paddles[1 - ID];
	if (ID === 1) {
		pos.ball = server.session.pos.ball;
	}
});

socket.on('end', function (server) {
	console.log("GameOver");
	p1Score = server.p1score;
	p2Score = server.p2score;
	gameStarted = false;
	sessionID = undefined;
	gameOver = true;
	scope.end();
	scope.$apply();	
});



function CONNECT() {
	if (connected || !socket.connected || !NAME) {
		return;
	}
	socket.emit('connectToServer', { id: -1, name: NAME });
}

function PLAY(opponent) {
	if (!connected || !opponent) {
		return;
	}
	opponentData = opponent;
	socket.emit('startGame', { client: clientData, opponent: opponent });
}

function SYNC(){
	const now = performance.now();
	if (!socket.connected || !socket.io.engine.transport.writable || now - lastSync < 1000 / 30) {
		return;
	}
	lastSync = now;
	const move = { id: sessionID, paddle: pos.paddles[ID] };
	if (ID === 0) {
		move.ball = pos.ball;
		move.round = p1Score + p2Score;
	}
	socket.emit('sync', move);
}

function REFRESH(){
	socket.emit('updates');
}




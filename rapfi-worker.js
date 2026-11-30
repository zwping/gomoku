importScripts('./vendor/rapfi/rapfi-single-simd128.js');

self.onmessage = async ({data}) => {
  try {
    let response = false;
    const engine = await Rapfi({
      locateFile: file => new URL('./vendor/rapfi/' + file, self.location.href).href,
      onReceiveStdout: line => {
        const move = /^\s*(\d+)\s*,\s*(\d+)\s*$/.exec(line);
        if (move && !response) {
          response = true;
          self.postMessage({x: Number(move[1]), y: Number(move[2])});
        } else if (/^ERROR/i.test(line)) {
          self.postMessage({error: line});
        }
      }
    });
    engine.sendCommand('START 15');
    engine.sendCommand('INFO rule 0');
    engine.sendCommand('INFO timeout_turn ' + data.ms);
    const black = [], white = [];
    for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) {
      if (data.board[y][x] === 1) black.push(`${x},${y},1`);
      if (data.board[y][x] === 2) white.push(`${x},${y},2`);
    }
    if (!black.length && !white.length) engine.sendCommand('BEGIN');
    else {
      // BOARD 的最后一方必须是对手，确保接下来由黑棋落子。
      const positions = black.concat(white);
      if (!white.length) positions.push('-1,-1,2');
      engine.sendCommand(['BOARD', ...positions, 'DONE'].join('\n'));
    }
    if (!response) self.postMessage({error: '引擎未返回落子'});
  } catch (error) {
    self.postMessage({error: error.message || String(error)});
  }
};

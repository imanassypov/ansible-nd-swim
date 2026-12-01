// SPDX-License-Identifier: Cisco Sample Code License, Version 1.1
'use strict';

const http = require('node:http');
const counts = new Map();
const bad = ['bad-http', 'bad-body', 'bad-info', 'bad-space'];

http.createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1');
  response.setHeader('Content-Type', 'application/json');
  if (request.method === 'POST' && url.pathname.endsWith('/actions/updateSoftware')) {
    counts.set('activation', (counts.get('activation') || 0) + 1);
    response.writeHead(202);
    response.end('{}');
  } else if (request.method === 'PUT' && url.pathname.endsWith('/updateGroups/fixture')) {
    response.writeHead(204);
    response.end();
  } else if (url.pathname.endsWith('/remoteStorage/fixture')) {
    response.end('{}');
  } else if (url.pathname.endsWith('/fabricSoftware/imageSummary')) {
    response.end(JSON.stringify({ nosImages: ['fixture.bin'] }));
  } else if (url.pathname.endsWith('/softwareUpdatePlan/summary')) {
    response.end(JSON.stringify({
      softwareUpdateSummary: { updatePlanStatus: 'Ready To Install' },
      updateGroups: [{
        updateGroupStatus: 'stageSuccess',
        installStatus: 'success',
        installStartTime: '2026-01-01T00:00:00.000Z',
        installEndTime: '2026-01-01T00:01:00.000Z',
      }],
    }));
  } else if (url.pathname === '/counts') {
    response.end(JSON.stringify(Object.fromEntries(counts)));
  } else if (url.pathname === '/inventory/switches') {
    const fabric = url.searchParams.get('fabricName');
    if (fabric === 'identity-http') {
      response.writeHead(503);
      response.end('{}');
      return;
    }
    const serials = bad.includes(fabric) ? ['ONE', fabric.toUpperCase()] : ['ONE', 'TWO'];
    const switches = serials.map((switchId) => ({ switchId, fabricName: fabric }));
    if (fabric === 'missing') switches.pop();
    if (fabric === 'duplicate') switches[1] = switches[0];
    if (fabric === 'wrong-fabric') switches[1].fabricName = 'other';
    response.end(JSON.stringify({ switches }));
  } else if (url.pathname.endsWith('/updateGroups')) {
    const fabric = url.pathname.split('/')[2];
    const serials = bad.includes(fabric) ? ['ONE', fabric.toUpperCase()] : ['ONE', 'TWO'];
    if (fabric === 'group-mismatch') serials[1] = 'OTHER';
    response.end(JSON.stringify({ updateGroups: [{ updateGroupName: 'fixture', updateGroupSwitches: serials }] }));
  } else if (url.pathname.endsWith('/bootflash-discovery')) {
    const serial = url.searchParams.get('serialNumber');
    const key = `discovery:${serial}`;
    counts.set(key, (counts.get(key) || 0) + 1);
    if (serial === 'BAD-HTTP') {
      response.writeHead(500);
      response.end('{}');
    } else {
      response.end(JSON.stringify(serial === 'BAD-BODY' ? 'error' : 'ok'));
    }
  } else if (url.pathname.endsWith('/bootflash-info')) {
    const serial = url.searchParams.get('serialNumber');
    const key = `info:${serial}`;
    counts.set(key, (counts.get(key) || 0) + 1);
    response.end(JSON.stringify({
      bootFlashSpaceMap: { 'bootflash:': {
        serialNumber: serial === 'BAD-INFO' ? 'OTHER' : serial,
        freeSpace: serial === 'BAD-SPACE' ? -1 : 1234,
      } },
    }));
  } else {
    response.writeHead(404);
    response.end('{}');
  }
}).listen(18765, '127.0.0.1');

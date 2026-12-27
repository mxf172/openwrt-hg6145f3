'use strict';
'require view';
'require poll';
'require dom';
'require xpon.rpc as xpon';

var DASHBOARD_CSS = [
	'.xpon-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin:16px 0}',
	'.xpon-card{background:var(--background-color-high,#fff);border:1px solid var(--border-color-medium,#e0e0e0);border-radius:10px;padding:14px 16px;box-shadow:0 1px 3px rgba(0,0,0,.06)}',
	'.xpon-card h3{margin:0 0 10px;font-size:15px;font-weight:600;border-bottom:1px solid var(--border-color-light,#eee);padding-bottom:8px}',
	'.xpon-kv{display:flex;justify-content:space-between;gap:12px;padding:5px 0;font-size:13px;line-height:1.5}',
	'.xpon-kv>span:first-child{color:var(--text-color-medium,#666);white-space:nowrap}',
	'.xpon-kv>span:last-child{font-weight:500;text-align:right;word-break:break-all}',
	'.xpon-hero{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:18px 20px;border-radius:12px;color:#fff;margin-top:12px}',
	'.xpon-hero.ok{background:linear-gradient(120deg,#1d8a4b,#2ea86a)}',
	'.xpon-hero.warn{background:linear-gradient(120deg,#b97a12,#e0a93c)}',
	'.xpon-hero.bad{background:linear-gradient(120deg,#b3362b,#d95b4c)}',
	'.xpon-hero h2{margin:0;font-size:22px;font-weight:600;color:#fff}',
	'.xpon-hero p{margin:6px 0 0;opacity:.92;font-size:13px}',
	'.xpon-hero .xpon-state{font-size:26px;font-weight:700;letter-spacing:.5px}',
	'.xpon-badge{display:inline-block;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:600;line-height:1.7}',
	'.xpon-badge.ok{background:#e2f4e8;color:#1d7a41}',
	'.xpon-badge.warn{background:#fdf1d8;color:#9c6709}',
	'.xpon-badge.bad{background:#fbe4e0;color:#b3362b}',
	'.xpon-badge.info{background:#e3ecfb;color:#2a53a0}',
	'.xpon-note{font-size:12px;color:var(--text-color-medium,#666);margin:8px 0 0;line-height:1.6}',
	'.xpon-section-title{margin:22px 0 8px;font-size:16px;font-weight:600}'
].join('\n');

function text(value) {
	return (value == null || value === '') ? '-' : String(value);
}

function flag(value) {
	if (value == null)
		return badge(_('Unknown'), 'info');
	return badge(value ? _('Yes') : _('No'), value ? 'ok' : 'bad');
}

function badge(label, kind) {
	return E('span', { 'class': 'xpon-badge ' + (kind || 'info') }, label);
}

function kv(label, value) {
	return E('div', { 'class': 'xpon-kv' }, [
		E('span', {}, label),
		E('span', {}, value)
	]);
}

function card(title, rows, note) {
	var children = [ E('h3', {}, title) ].concat(rows);
	if (note)
		children.push(E('p', { 'class': 'xpon-note' }, note));
	return E('div', { 'class': 'xpon-card' }, children);
}

function table(headers, items, fields) {
	var rows = [ E('tr', {}, headers.map(function(h) { return E('th', {}, h); })) ];
	items.forEach(function(item) {
		rows.push(E('tr', {}, fields.map(function(f) {
			var v = item[f];
			return E('td', {}, (typeof v === 'object' && v !== null) ? v : text(v));
		})));
	});
	if (!items.length)
		rows.push(E('tr', {}, [ E('td', { colspan: headers.length }, _('No objects reported')) ]));
	return E('table', { 'class': 'table' }, rows);
}

function hexBytes(hex) {
	var out = [];
	if (typeof hex !== 'string')
		return out;
	hex = hex.replace(/[^0-9a-fA-F]/g, '');
	for (var i = 0; i + 1 < hex.length; i += 2)
		out.push(parseInt(hex.substr(i, 2), 16));
	return out;
}

function bytesToText(bytes) {
	var s = '';
	for (var i = 0; i < bytes.length; i++) {
		if (bytes[i] === 0)
			break;
		s += String.fromCharCode(bytes[i]);
	}
	return s;
}

function loidAuthText(status) {
	switch (status) {
	case 1: return badge(_('Accepted'), 'ok');
	case 2: return badge(_('LOID not provisioned on OLT'), 'bad');
	case 3: return badge(_('LOID password mismatch'), 'bad');
	case 4: return badge(_('LOID conflict'), 'bad');
	case 0: return badge(_('Not authenticated yet'), 'warn');
	default: return badge(_('Unknown'), 'info');
	}
}

function safe(fn) {
	return fn().then(function(v) { return { value: v }; })
		.catch(function(e) { return { error: e && e.message ? e.message : String(e) }; });
}

function snapshot() {
	return safe(xpon.ponStatus).then(function(pon) {
		var netdev = pon.value && pon.value.netdev;
		var jobs = {
			pon: Promise.resolve(pon),
			endpoints: safe(function() { return xpon.endpoints(netdev); }),
			unis: safe(function() { return xpon.unis(netdev); }),
			omci: safe(function() { return xpon.status(0); }),
			serial: safe(function() { return xpon.configGet(0, 'serial'); }),
			vendor: safe(function() { return xpon.configGet(0, 'vendor-id'); }),
			equipment: safe(function() { return xpon.configGet(0, 'equipment-id'); }),
			loid: safe(function() { return xpon.configGet(0, 'loid'); }),
			loidMe: safe(function() { return xpon.mibGet(0, 65530, 0); })
		};
		var keys = Object.keys(jobs);
		return Promise.all(keys.map(function(k) { return jobs[k]; })).then(function(values) {
			var out = {};
			keys.forEach(function(k, i) { out[k] = values[i]; });
			return out;
		});
	});
}

function hero(data) {
	var pon = data.pon.value || {};
	var reg = text(pon.registration_name);
	var kind = 'warn';
	if (/O5|operational/i.test(reg))
		kind = 'ok';
	else if (/O1|down|unavailable|unknown/i.test(reg) || pon.los === true || pon.los === 1)
		kind = 'bad';

	return E('div', { 'class': 'xpon-hero ' + kind }, [
		E('div', {}, [
			E('h2', {}, _('xPON Status')),
			E('p', {}, '%s · %s · %s'.format(text(pon.netdev), text(pon.mode_name), text(pon.onu_type_name)))
		]),
		E('div', { 'class': 'xpon-state' }, reg)
	]);
}

function cards(data) {
	var pon = data.pon.value || {};
	var omci = data.omci.value || {};
	var loidBytes = hexBytes(data.loidMe.value && data.loidMe.value.data);
	var loidFromMe = loidBytes.length >= 41 ? bytesToText(loidBytes.slice(4, 28)) : '';
	var loidStatus = loidBytes.length >= 41 ? loidBytes[40] : null;
	var loidValue = (data.loid.value && data.loid.value.value) || loidFromMe;

	var link = card(_('Optical link'), [
		kv(_('Loss of signal'), flag(pon.los)),
		kv(_('Signal detected'), flag(pon.signal_detect)),
		kv(_('Carrier'), flag(pon.carrier)),
		kv(_('PON mode'), text(pon.mode_name)),
		kv(_('Ethernet UNIs'), text(pon.uni_count))
	]);

	var identity = card(_('ONU identity'), [
		kv(_('GPON serial number'), text(data.serial.value && data.serial.value.value)),
		kv(_('Vendor ID'), text(data.vendor.value && data.vendor.value.value)),
		kv(_('Equipment ID'), text(data.equipment.value && data.equipment.value.value)),
		kv(_('ONU type'), text(pon.onu_type_name))
	], _('Identity fields are edited in Configuration. Empty fields keep the value supplied by the device tree, NVMEM or driver.'));

	var loidRows = [
		kv(_('LOID'), text(loidValue)),
		kv(_('LOID authentication'), loidAuthText(loidStatus))
	];
	var loidNote;
	if (!loidValue)
		loidNote = _('No LOID configured. China Unicom/Telecom lines that authenticate with LOID need the 24 character LOID from your ISP; the optional LOID password can stay empty.');
	else if (loidStatus == null)
		loidNote = _('The OLT has not queried the CTC LOID authentication object (OMCI ME 65530) yet.');
	var loid = card(_('LOID authentication (CTC ME 65530)'), loidRows, loidNote);

	var session = card(_('OMCI session'), [
		kv(_('OMCI state'), text(omci.state_name || omci.state)),
		kv(_('ONU-ID'), text(omci.onu_id)),
		kv(_('MIB synchronisation'), text(omci.mib_sync)),
		kv(_('Agent operational'), flag(omci.agent_operational)),
		kv(_('Frames received / sent'), '%s / %s'.format(text(omci.rx_packets), text(omci.tx_packets)))
	]);

	return E('div', { 'class': 'xpon-grid' }, [ link, identity, loid, session ]);
}

function runtime(data) {
	var nodes = [ hero(data), cards(data) ];

	if (data.pon.error)
		nodes.unshift(E('div', { 'class': 'alert-message warning' },
			_('Unable to read xPON runtime state: %s').format(data.pon.error)));

	nodes.push(E('h3', { 'class': 'xpon-section-title' }, _('Endpoints')));
	nodes.push(data.endpoints.error
		? E('p', {}, data.endpoints.error)
		: table([ _('ID'), _('Interface'), _('Type'), _('Wire ID'), _('Scheduler'), _('Queue') ],
			(data.endpoints.value || []).map(function(ep) {
				return Object.assign({}, ep, { type: ep.type === 0 ? 'GEM' : ep.type === 1 ? 'LLID' : ep.type });
			}), [ 'id', 'name', 'type', 'wire_id', 'scheduler_id', 'queue' ]));

	nodes.push(E('h3', { 'class': 'xpon-section-title' }, _('Ethernet UNIs')));
	nodes.push(data.unis.error
		? E('p', {}, data.unis.error)
		: table([ _('ID'), _('Interface'), _('Enabled'), _('Carrier') ],
			(data.unis.value || []).map(function(uni) {
				return Object.assign({}, uni, { enabled: flag(uni.enabled), carrier: flag(uni.carrier) });
			}), [ 'id', 'name', 'enabled', 'carrier' ]));

	return E('div', {}, nodes);
}

return view.extend({
	load: snapshot,
	render: function(data) {
		poll.add(function() {
			return snapshot().then(function(next) {
				var node = document.getElementById('xpon-runtime');
				if (node)
					dom.content(node, runtime(next));
			});
		}, 5);
		return E('div', {}, [
			E('style', {}, DASHBOARD_CSS),
			E('div', { id: 'xpon-runtime' }, runtime(data))
		]);
	},
	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});

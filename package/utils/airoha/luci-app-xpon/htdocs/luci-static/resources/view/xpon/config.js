'use strict';
'require view';
'require form';
'require uci';
'require ui';

var STYLE_ID = 'xpon-config-layout';

var LAYOUT_CSS = `
.xpon-cfg .cbi-map > h2 {
	margin-bottom: .4rem;
}

.xpon-cfg .cbi-map > .cbi-map-descr {
	margin-bottom: .2rem;
}

.xpon-cfg .cbi-tabmenu {
	margin: 16px 0 0;
	display: flex;
	flex-wrap: wrap;
	gap: 4px;
	border-bottom: none;
}

.xpon-cfg .cbi-tabmenu > li > a {
	padding: 9px 18px;
	border-radius: 8px 8px 0 0;
	font-weight: 500;
	transition: background .15s ease-in-out, color .15s ease-in-out;
}

.xpon-cfg .xpon-pane > h3 {
	display: none;
}

.xpon-cfg .xpon-pane[data-tab-active="true"] {
	padding: 18px 20px 6px;
	background: var(--background-color-high, #fff);
	border: 1px solid var(--border-color-low, rgba(0, 0, 0, .12));
	border-radius: 0 10px 10px 10px;
	box-shadow: 0 1px 3px rgba(0, 0, 0, .06);
}

.xpon-cfg .xpon-pane > .cbi-section-node {
	padding-top: 4px;
}

.xpon-cfg .xpon-2col > .cbi-section-node {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
	column-gap: 28px;
	align-items: start;
}

.xpon-cfg .cbi-value {
	margin-bottom: 14px;
}

.xpon-cfg .cbi-input-text,
.xpon-cfg .cbi-input-password {
	width: 100%;
	box-sizing: border-box;
}

@media (max-width: 700px) {
	.xpon-cfg .xpon-2col > .cbi-section-node {
		grid-template-columns: 1fr;
	}
}
`;

function ensureStyle() {
	if (document.getElementById(STYLE_ID))
		return;

	document.head.appendChild(E('style', { 'id': STYLE_ID }, LAYOUT_CSS));
}

return view.extend({
	load: function() {
		return uci.load('xpon');
	},

	render: function(data) {
		var m, s, o;

		var titles = [
			_('Device'),
			_('GPON 代理'),
			_('ONU identity'),
			_('LOID 认证')
		];

		m = new form.Map('xpon', _('GPON 参数配置'),
			_('对内核 GPON OMCI 代理的用户态覆盖配置。OMCI 设置作用于 GPON 与 XGS-PON；每次 UCI 提交都会通过原生 C 绑定自动生效。身份标识字段留空时，沿用内核、设备树、NVMEM 或驱动提供的值。'));

		s = m.section(form.NamedSection, 'main', 'agent', titles[0]);
		s.anonymous = true;
		s.addremove = false;
		o = s.option(form.Value, 'netdev', _('PON network device'));
		o.placeholder = _('自动选择唯一的 GPON 设备');
		o.description = _('仅当设备只有一个 GPON 接口时留空；接口索引在运行时解析。');

		s = m.section(form.NamedSection, 'main', 'agent', titles[1]);
		s.anonymous = true;
		s.addremove = false;

		o = s.option(form.Value, 'device', _('OMCI device'));
		o.datatype = 'uinteger';
		o.default = '0';

		/* xpon.agent applies only the options present in UCI, and a flag
		 * left at its default would be removed: write them all. */
		o = s.option(form.Flag, 'enabled', _('Enable baseline agent'));
		o.default = o.enabled;
		o.rmempty = false;

		o = s.option(form.Flag, 'permissive', _('Permissive mode'));
		o.default = o.enabled;
		o.rmempty = false;
		o.description = _('Allow interoperability fallbacks for OLT behavior not covered by the strict standard path.');

		o = s.option(form.Flag, 'fake_omci', _('Fake unsupported OMCI responses'));
		o.default = o.disabled;
		o.rmempty = false;

		o = s.option(form.Flag, 'dying_gasp', _('Dying gasp'));
		o.default = o.enabled;
		o.rmempty = false;

		o = s.option(form.Flag, 'reboot', _('Allow OLT-requested reboot'));
		o.default = o.enabled;
		o.rmempty = false;

		o = s.option(form.ListValue, 'olt_profile', _('OLT profile'));
		[ ['auto', _('Auto detect')], ['generic', _('Generic')], ['nokia-alcl', _('Nokia / Alcatel-Lucent')],
		  ['dasan', _('DASAN')], ['huawei', _('Huawei')], ['fiberhome', _('FiberHome')], ['zte', _('ZTE')],
		  ['unspecified', _('Unspecified')] ].forEach(function(v) { o.value(v[0], v[1]); });
		o.default = 'auto';

		o = s.option(form.ListValue, 'olt_profile_force', _('Force OLT profile'));
		[ ['unspecified', _('Do not force')], ['generic', _('Generic')], ['nokia-alcl', _('Nokia / Alcatel-Lucent')],
		  ['dasan', _('DASAN')], ['huawei', _('Huawei')], ['fiberhome', _('FiberHome')], ['zte', _('ZTE')] ].forEach(function(v) { o.value(v[0], v[1]); });
		o.default = 'unspecified';

		s = m.section(form.NamedSection, 'main', 'agent', titles[2]);
		s.anonymous = true;
		s.addremove = false;

		o = s.option(form.Value, 'serial', _('GPON serial number'));
		o.datatype = 'maxlength(32)';
		o.placeholder = 'MSTC12345678';
		o.description = _('Accepted by the kernel as the configured serial representation.');

		o = s.option(form.Value, 'vendor_id', _('Vendor ID'));
		o.datatype = 'maxlength(16)';
		o.placeholder = 'MSTC';

		o = s.option(form.Value, 'hardware_version', _('Hardware version'));
		o.datatype = 'maxlength(14)';

		o = s.option(form.Value, 'software_version_0', _('Software image 0 version'));
		o.datatype = 'maxlength(14)';

		o = s.option(form.Value, 'software_version_1', _('Software image 1 version'));
		o.datatype = 'maxlength(14)';

		o = s.option(form.Value, 'equipment_id', _('Equipment ID'));
		o.datatype = 'maxlength(20)';

		o = s.option(form.Value, 'password', _('SLID / GPON password'));
		o.password = true;
		o.datatype = 'maxlength(32)';
		o.description = _('Only used by OLTs that authenticate with the 10 byte PLOAM password. This is not the LOID: leave empty on China Unicom/Telecom LOID lines.');

		o = s.option(form.Value, 'omcc_version', _('OMCC version'));
		o.placeholder = '0xA1';
		o.description = _('Decimal or hexadecimal byte value. Leave empty to retain the current kernel value.');

		o = s.option(form.Value, 'traffic_management_option', _('Traffic management option'));
		o.datatype = 'range(0,255)';

		o = s.option(form.ListValue, 'onu_type', _('ONU type'));
		o.value('', _('Keep kernel value'));
		[ 'Other', 'SFU', 'HGU', 'MDU', 'SBU', 'MTU', 'CBU' ].forEach(function(name, value) {
			o.value(String(value), name);
		});

		o = s.option(form.Value, 'uni_count', _('UNI count'));
		o.datatype = 'range(0,255)';

		s = m.section(form.NamedSection, 'main', 'agent', titles[3]);
		s.anonymous = true;
		s.addremove = false;

		o = s.option(form.Value, 'loid', _('LOID'));
		o.datatype = 'maxlength(24)';
		o.placeholder = _('Up to 24 ASCII characters');
		o.description = _('Logical ONU identifier issued by your ISP. It is reported to the OLT through the CTC LOID authentication object (OMCI ME 65530) after the ONU reaches O5.');

		o = s.option(form.Value, 'loid_password', _('LOID password'));
		o.password = true;
		o.datatype = 'maxlength(12)';
		o.placeholder = _('Empty when the ISP only uses LOID');
		o.description = _('Optional authentication password of at most 12 characters. Leave empty when your line uses LOID only. The authentication result returned by the OLT is shown on the xPON status page: accepted, unknown LOID, wrong LOID password or LOID already in use.');

		return m.render().then(function(node) {
			ensureStyle();

			var sections = [];

			for (var i = 0; i < node.children.length; i++)
				if (node.children[i].classList.contains('cbi-section'))
					sections.push(node.children[i]);

			/* 把四个大类收进标签容器，容器每次渲染都是新的，
			 * 这样保存后重建也能正确恢复标签。 */
			var holder = E('div', { 'class': 'xpon-tabs' });
			node.appendChild(holder);

			sections.forEach(function(sec, idx) {
				sec.setAttribute('data-tab', 'xpon-tab-' + idx);
				sec.setAttribute('data-tab-title', titles[idx] || '');
				sec.classList.add('xpon-pane');

				/* ONU 身份标识字段多，标签页内分两栏 */
				if (idx === 2)
					sec.classList.add('xpon-2col');

				holder.appendChild(sec);
			});

			ui.tabs.initTabGroup(holder.childNodes);

			return E('div', { 'class': 'xpon-cfg' }, node);
		});
	}
});

'use strict';
'require view';
'require form';
'require uci';

return view.extend({
	load: function() {
		return uci.load('xpon');
	},

	render: function(data) {
		var m, s, o;
		m = new form.Map('xpon', _('GPON 参数配置'),
			_('对内核 GPON OMCI 代理的用户态覆盖配置。OMCI 设置作用于 GPON 与 XGS-PON；每次 UCI 提交都会通过原生 C 绑定自动生效。身份标识字段留空时，沿用内核、设备树、NVMEM 或驱动提供的值。'));

		s = m.section(form.NamedSection, 'main', 'agent', _('Device'));
		s.anonymous = true;
		s.addremove = false;
		o = s.option(form.Value, 'netdev', _('PON network device'));
		o.placeholder = _('自动选择唯一的 GPON 设备');
		o.description = _('仅当设备只有一个 GPON 接口时留空；接口索引在运行时解析。');

		s = m.section(form.NamedSection, 'main', 'agent', _('GPON 代理'));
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

		s = m.section(form.NamedSection, 'main', 'agent', _('ONU identity'));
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

		s = m.section(form.NamedSection, 'main', 'agent', _('LOID 认证'));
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

		return m.render();
	}
});

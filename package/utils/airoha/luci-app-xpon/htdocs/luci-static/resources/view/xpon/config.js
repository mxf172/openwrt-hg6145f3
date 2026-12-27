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

		m = new form.Map('xpon', _('xPON Configuration'),
			_('Settings below are applied to the in-kernel OMCI agent automatically after every save. Identity fields are optional: leave a field empty to keep the value supplied by the device tree, NVMEM or the driver.'));

		s = m.section(form.NamedSection, 'main', 'agent', _('xPON Agent'));
		s.anonymous = true;
		s.addremove = false;

		s.tab('general', _('General'));
		s.tab('identity', _('ONU Identity'));
		s.tab('loid', _('LOID Authentication'));
		s.tab('advanced', _('OMCI Advanced'));

		/* ---------------------------------------------------------- general */
		o = s.taboption('general', form.Value, 'netdev', _('PON network device'));
		o.placeholder = _('Automatic');
		o.description = _('Leave empty when only one xPON device is present. The interface index is resolved at runtime.');

		o = s.taboption('general', form.Value, 'device', _('OMCI device index'));
		o.datatype = 'uinteger';
		o.default = '0';

		o = s.taboption('general', form.Flag, 'enabled', _('Enable baseline OMCI agent'));
		o.default = o.enabled;
		o.rmempty = false;

		o = s.taboption('general', form.ListValue, 'olt_profile', _('OLT profile'));
		[ ['auto', _('Auto detect')], ['generic', _('Generic')], ['nokia-alcl', _('Nokia / Alcatel-Lucent')],
		  ['dasan', _('DASAN')], ['huawei', _('Huawei')], ['fiberhome', _('FiberHome')], ['zte', _('ZTE')],
		  ['unspecified', _('Unspecified')] ].forEach(function(v) { o.value(v[0], v[1]); });
		o.default = 'auto';
		o.description = _('Keep Auto detect unless your ISP requires a vendor specific OMCI dialect.');

		/* --------------------------------------------------------- identity */
		o = s.taboption('identity', form.Value, 'serial', _('GPON serial number'));
		o.datatype = 'maxlength(32)';
		o.placeholder = 'SCTY12345678';
		o.description = _('Format: four ASCII vendor letters followed by eight hexadecimal digits, for example SCTYD2030F90. Use the serial number registered by your ISP.');

		o = s.taboption('identity', form.Value, 'vendor_id', _('Vendor ID'));
		o.datatype = 'maxlength(16)';
		o.placeholder = 'SCTY';
		o.description = _('Usually derived from the serial number automatically; only fill this in when the OLT checks it separately.');

		o = s.taboption('identity', form.Value, 'equipment_id', _('Equipment ID'));
		o.datatype = 'maxlength(20)';

		o = s.taboption('identity', form.Value, 'hardware_version', _('Hardware version'));
		o.datatype = 'maxlength(14)';

		o = s.taboption('identity', form.Value, 'software_version_0', _('Software image 0 version'));
		o.datatype = 'maxlength(14)';

		o = s.taboption('identity', form.Value, 'software_version_1', _('Software image 1 version'));
		o.datatype = 'maxlength(14)';

		o = s.taboption('identity', form.ListValue, 'onu_type', _('ONU type'));
		o.value('', _('Keep kernel value'));
		[ 'Other', 'SFU', 'HGU', 'MDU', 'SBU', 'MTU', 'CBU' ].forEach(function(name, value) {
			o.value(String(value), name);
		});

		o = s.taboption('identity', form.Value, 'uni_count', _('UNI count'));
		o.datatype = 'range(0,255)';

		o = s.taboption('identity', form.Value, 'password', _('PLOAM password (SLID)'));
		o.password = true;
		o.datatype = 'maxlength(20)';
		o.description = _('Only used by OLTs that authenticate with the 10 byte PLOAM password. This is not the LOID: leave empty on China Unicom/Telecom LOID lines.');

		/* ------------------------------------------------------------- loid */
		o = s.taboption('loid', form.Value, 'loid', _('LOID'));
		o.datatype = 'maxlength(24)';
		o.placeholder = _('Up to 24 ASCII characters');
		o.description = _('Logical ONU identifier issued by your ISP. It is reported to the OLT through the CTC LOID authentication object (OMCI ME 65530) after the ONU reaches O5.');

		o = s.taboption('loid', form.Value, 'loid_password', _('LOID password'));
		o.password = true;
		o.datatype = 'maxlength(12)';
		o.placeholder = _('Empty when the ISP only uses LOID');
		o.description = _('Optional authentication password of at most 12 characters. Leave empty when your line uses LOID only. The authentication result returned by the OLT is shown on the xPON status page: accepted, unknown LOID, wrong LOID password or LOID already in use.');

		/* --------------------------------------------------------- advanced */
		o = s.taboption('advanced', form.ListValue, 'olt_profile_force', _('Force OLT profile'));
		[ ['unspecified', _('Do not force')], ['generic', _('Generic')], ['nokia-alcl', _('Nokia / Alcatel-Lucent')],
		  ['dasan', _('DASAN')], ['huawei', _('Huawei')], ['fiberhome', _('FiberHome')], ['zte', _('ZTE')] ].forEach(function(v) { o.value(v[0], v[1]); });
		o.default = 'unspecified';

		o = s.taboption('advanced', form.Flag, 'permissive', _('Permissive mode'));
		o.default = o.enabled;
		o.rmempty = false;
		o.description = _('Allow interoperability fallbacks for OLT behaviour not covered by the strict standard path.');

		o = s.taboption('advanced', form.Flag, 'fake_omci', _('Answer unsupported OMCI requests with placeholders'));
		o.default = o.disabled;
		o.rmempty = false;
		o.description = _('Only enable this for debugging. Placeholder answers can make an OLT accept a partially working ONU.');

		o = s.taboption('advanced', form.Flag, 'dying_gasp', _('Send dying gasp'));
		o.default = o.enabled;
		o.rmempty = false;

		o = s.taboption('advanced', form.Flag, 'reboot', _('Allow OLT-requested reboot'));
		o.default = o.enabled;
		o.rmempty = false;

		o = s.taboption('advanced', form.Value, 'omcc_version', _('OMCC version'));
		o.placeholder = '0xA1';
		o.description = _('Decimal or hexadecimal byte value. Leave empty to keep the kernel default.');

		o = s.taboption('advanced', form.Value, 'traffic_management_option', _('Traffic management option'));
		o.datatype = 'range(0,255)';

		return m.render();
	}
});

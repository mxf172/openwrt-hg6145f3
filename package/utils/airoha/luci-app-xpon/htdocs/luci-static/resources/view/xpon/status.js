'use strict';'require view';'require poll';'require dom';'require xpon.rpc as xpon';

var DASHBOARD_CSS=['.xpon-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin:16px 0}','.xpon-card{background:var(--background-color-high,#fff);border:1px solid var(--border-color-medium,#e0e0e0);border-radius:10px;padding:14px 16px;box-shadow:0 1px 3px rgba(0,0,0,.06)}','.xpon-card h3{margin:0 0 10px;font-size:15px;font-weight:600;border-bottom:1px solid var(--border-color-light,#eee);padding-bottom:8px}','.xpon-kv{display:flex;justify-content:space-between;gap:12px;padding:5px 0;font-size:13px;line-height:1.5}','.xpon-kv>span:first-child{color:var(--text-color-medium,#666);white-space:nowrap}','.xpon-kv>span:last-child{font-weight:500;text-align:right;word-break:break-all}','.xpon-hero{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:18px 20px;border-radius:12px;color:#fff;margin-top:12px}','.xpon-hero.ok{background:linear-gradient(120deg,#1d8a4b,#2ea86a)}','.xpon-hero.warn{background:linear-gradient(120deg,#b97a12,#e0a93c)}','.xpon-hero.bad{background:linear-gradient(120deg,#b3362b,#d95b4c)}','.xpon-hero h2{margin:0;font-size:22px;font-weight:600;color:#fff}','.xpon-hero p{margin:6px 0 0;opacity:.92;font-size:13px}','.xpon-hero .xpon-state{font-size:26px;font-weight:700;letter-spacing:.5px}','.xpon-badge{display:inline-block;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:600;line-height:1.7}','.xpon-badge.ok{background:#e2f4e8;color:#1d7a41}','.xpon-badge.warn{background:#fdf1d8;color:#9c6709}','.xpon-badge.bad{background:#fbe4e0;color:#b3362b}','.xpon-badge.info{background:#e3ecfb;color:#2a53a0}','.xpon-note{font-size:12px;color:var(--text-color-medium,#666);margin:8px 0 0;line-height:1.6}','.xpon-section-title{margin:22px 0 8px;font-size:16px;font-weight:600}','.xpon-role{font-weight:600}','.xpon-role.ok{color:#1d8a4b}','.xpon-role.warn{color:#b97a12}','.xpon-role.info{color:#2a53a0}','.xpon-role.muted{color:#8a8a8a;font-weight:400}'].join('\n');

function text(value){return (value==null||value==='')?'-':String(value);}
function badge(label,kind){return E('span',{'class':'xpon-badge '+(kind||'info')},label);}
function kv(label,value){return E('div',{'class':'xpon-kv'},[E('span',{},label),E('span',{},value)]);}
function card(title,rows,note){var children=[E('h3',{},title)].concat(rows);if(note)children.push(E('p',{'class':'xpon-note'},note));return E('div',{'class':'xpon-card'},children);}
function table(headers,items,fields){var rows=[E('tr',{},headers.map(function(h){return E('th',{},h);}))];items.forEach(function(item){rows.push(E('tr',{},fields.map(function(f){var v=item[f];return E('td',{},(typeof v==='object'&&v!==null)?v:text(v));})));});if(!items.length)rows.push(E('tr',{},[E('td',{colspan:headers.length},'暂无对象')]));return E('table',{'class':'table'},rows);}

function hexBytes(hex){var out=[];if(typeof hex!=='string')return out;hex=hex.replace(/[^0-9a-fA-F]/g,'');for(var i=0;i+1<hex.length;i+=2)out.push(parseInt(hex.substr(i,2),16));return out;}
function bytesToText(bytes){var s='';for(var i=0;i<bytes.length;i++){if(bytes[i]===0)break;s+=String.fromCharCode(bytes[i]);}return s;}
function fmtTemp(c){return (c==null)?'-':c.toFixed(2)+' °C';}
function uwToDbm(uw){return (uw==null||uw<=0)?null:10*Math.log(uw/1000)/Math.LN10;}
function fmtPower(uw){var dbm=uwToDbm(uw);return (dbm==null)?'-':(dbm>=0?'+':'')+dbm.toFixed(2)+' dBm';}
function powerBadge(uw){var dbm=uwToDbm(uw);if(dbm==null)return badge('无光','bad');if(dbm<-30)return badge('光功率过低','bad');if(dbm<-27)return badge('偏弱','warn');return null;}
function flag(value){if(value==null)return badge('未知','info');return badge(value?'是':'否',value?'ok':'bad');}

function safe(fn){return fn().then(function(v){return{value:v};}).catch(function(e){return{error:e&&e.message?e.message:String(e)};});}

function snapshot(){return safe(xpon.ponStatus).then(function(pon){var netdev=pon.value&&pon.value.netdev;var jobs={pon:Promise.resolve(pon),optical:safe(function(){return xpon.optical();}),ethernet:safe(function(){return xpon.ethernetPorts();}),endpoints:safe(function(){return xpon.endpoints(netdev);}),unis:safe(function(){return xpon.unis(netdev);}),omci:safe(function(){return xpon.status(0);}),serial:safe(function(){return xpon.configGet(0,'serial');}),vendor:safe(function(){return xpon.configGet(0,'vendor-id');}),equipment:safe(function(){return xpon.configGet(0,'equipment-id');}),loid:safe(function(){return xpon.configGet(0,'loid');}),loidMe:safe(function(){return xpon.mibGet(0,65530,0);}),mib:safe(function(){return xpon.mibList(0);})};var keys=Object.keys(jobs);return Promise.all(keys.map(function(k){return jobs[k];})).then(function(values){var out={};keys.forEach(function(k,i){out[k]=values[i];});return out;});});}

function hero(data){var pon=data.pon.value||{};var reg=text(pon.registration_name);var kind='warn';if(/O5|operational/i.test(reg))kind='ok';else if(/O1|down|unavailable|unknown/i.test(reg))kind='bad';return E('div',{'class':'xpon-hero '+kind},[E('div',{},[E('h2',{},'GPON 运行状态'),E('p',{},'%s · %s · %s'.format(text(pon.netdev),text(pon.mode_name),text(pon.onu_type_name)))]),E('div',{'class':'xpon-state'},reg)]);}

function loidAuthText(status,registered){if(status===1)return badge('已认证','ok');if(status===2)return badge('OLT 侧未配置 LOID','bad');if(status===3)return badge('LOID 密码错误','bad');if(status===4)return badge('LOID 冲突','bad');if(status>4)return badge('认证失败','bad');if(registered)return badge('已认证（PON 已注册）','ok');if(status===0)return badge('尚未认证','warn');return badge('未知','info');}

function cards(data){var pon=data.pon.value||{};var omci=data.omci.value||{};var opt=data.optical.value||{};var eth=(data.unis&&data.unis.value)||(data.ethernet&&data.ethernet.value)||[];var loidBytes=hexBytes(data.loidMe.value&&data.loidMe.value.data);var loidFromMe=loidBytes.length>=41?bytesToText(loidBytes.slice(4,28)):'';var loidStatus=loidBytes.length>=41?loidBytes[40]:null;var loidValue=(data.loid.value&&data.loid.value.value)||loidFromMe;var registered=/operational/i.test(String(pon.registration_name||''));

var rxBadge=powerBadge(opt.rx_uw);
var link=card('光路',[
 kv('光模块温度',fmtTemp(opt.temperature_c)),
 kv('发送光功率',fmtPower(opt.tx_uw)),
 kv('接收光功率',E('span',{},[fmtPower(opt.rx_uw),rxBadge?E('span',{},[' ',rxBadge]):''])),
 kv('PON 模式',text(pon.mode_name)),
 kv('以太网 UNI',String(eth.length)+' 个')
]);

var identity=card('ONU 身份标识',[kv('GPON SN (hex)',text(data.serial.value&&data.serial.value.value)),kv('厂商 ID',text(data.vendor.value&&data.vendor.value.value)),kv('设备型号',text(data.equipment.value&&data.equipment.value.value)),kv('ONU 类型',text(pon.onu_type_name))],'身份字段在「参数配置」中修改；留空时沿用设备树、NVMEM 或驱动提供的值。');

var loidRows=[kv('LOID',text(loidValue)),kv('LOID 认证',loidAuthText(loidStatus,registered))];
var loidNote;
if(!loidValue)loidNote='未配置 LOID。联通/电信采用 LOID 认证的线路需要填写 24 位 LOID，LOID 密码可留空。';
else if(registered)loidNote='PON 已注册到 O5；LOID 认证由 OLT 在注册阶段完成，ME 65530 未被查询时以注册状态为准。';
else if(loidStatus==null)loidNote='OLT 尚未查询 CTC LOID 认证对象（ME 65530）。';
var loid=card('LOID 认证（CTC ME 65530）',loidRows,loidNote);

var session=card('OMCI 会话',[kv('OMCI 状态',text(omci.state_name||omci.state)),kv('ONU-ID',text(omci.onu_id)),kv('MIB 同步',text(omci.mib_sync)),kv('代理运行中',flag(omci.agent_operational)),kv('收发报文',('%s / %s').format(text(omci.rx_packets),text(omci.tx_packets)))]);

return E('div',{'class':'xpon-grid'},[link,identity,loid,session]);}

/* VLAN 与业务含义全部由 OLT 注册后下发，本地不做任何固定编号/功能映射：
 *   ME 84  VLAN tagging filter data —— 每个 UNI 实例的 VLAN 过滤表（含 PCP 与过滤动作）
 *   ME 171 Extended VLAN tagging operation —— 扩展 VLAN 规则；filter_outer_vid=4096 表示“任意 VLAN”，
 *          这类规则只描述默认行为（如剥 Tag），不作为具体业务 VLAN 显示
 * 功能说明由“承载 UNI 实例 + PCP + OMCI 动作”现场推导，运营商调整规划后无需改代码。 */
function fwdText(op){
	switch(Number(op)){
	case 0:return '转发';
	case 1:return '丢弃';
	case 2:return '转发并保留 Tag';
	case 3:return '转发并加 Tag';
	default:return (op==null)?null:('过滤模式 '+op);
	}
}

function vlanRows(data){
	var objs=(data.mib&&data.mib.value)||[];
	var map={};
	function add(vid,uni,pbit,act,src){
		if(!vid||vid===4096)return;
		if(!map[vid])map[vid]={vid:vid,unis:{},pcp:{},acts:{},src:{}};
		if(uni!=null)map[vid].unis['UNI 实例 '+uni]=1;
		if(pbit!=null&&pbit!==15)map[vid].pcp[pbit]=1;
		if(act)map[vid].acts[act]=1;
		map[vid].src[src]=1;
	}
	objs.forEach(function(o){
		var cls=Number(o.class_id);
		if(cls===84&&o.vlan_filter&&Array.isArray(o.vlan_filter.entries)){
			var fwd=fwdText(o.vlan_filter.forward_operation);
			o.vlan_filter.entries.forEach(function(e){
				add(Number(e.vid),o.entity_id,e.pbit,fwd,'ME 84');
			});
		}
		if(cls===171&&o.extended_vlan&&Array.isArray(o.extended_vlan.rules)){
			o.extended_vlan.rules.forEach(function(r){
				var vid=Number(r.filter_outer_vid);
				if(!vid||vid===4096)return;		/* 任意 VLAN：属于默认规则，不列出 */
				var act=[];
				if(r.tags_to_remove!=null)act.push('剥 '+r.tags_to_remove+' 层 Tag');
				if(r.treat_outer_vid)act.push('改外层 VLAN '+r.treat_outer_vid);
				add(vid,null,(r.filter_outer_pbit===15?null:r.filter_outer_pbit),act.join('，'),'ME 171');
			});
		}
	});
	return Object.keys(map).map(function(k){return map[k];}).sort(function(a,b){return a.vid-b.vid;});
}

function vlanFunction(v){
	var parts=[];
	var unis=Object.keys(v.unis),acts=Object.keys(v.acts),pcp=Object.keys(v.pcp);
	parts.push(unis.length?('下发到 '+unis.join('、')):'UNI 未上报（规则级 VLAN）');
	if(pcp.length)parts.push('PCP '+pcp.join('/'));
	if(acts.length)parts.push(acts.join('、'));
	return parts.join('；');
}

/* 主动探测：候选 VLAN 仍来自 OMCI，探测只是对每个候选 VLAN 临时建子接口发
 * PPPoE PADI / DHCP DISCOVER，已在使用的 VLAN 由后端跳过，不会打断现网。 */
var probeState={busy:false,results:{},error:null};
var lastData=null;
var repaint=function(){};

/* VLAN → GEM 端口：ME 84（按 UNI 实例的 VLAN 过滤表）→ ME 47（MAC 桥端口，tp_type=3
 * 表示指向 GEM IW TP，tp_pointer 是 ME 266 实例）→ ME 266（gem_port_id 指向 ME 268
 * 实例）→ ME 268（首字段即 GEM 端口号）。链路任一环缺失就不显示，避免给出错误的映射。 */
function gemByVlan(data){
	var objs=(data.mib&&data.mib.value)||[],me47={},me266={},me268={},out={};
	function word(hex,off){return (hex&&hex.length>=off+4)?parseInt(hex.substr(off,4),16):null;}
	function byte(hex,off){return (hex&&hex.length>=off+2)?parseInt(hex.substr(off,2),16):null;}
	objs.forEach(function(o){
		var hex=String(o.data||'').replace(/[^0-9a-fA-F]/g,''),id=Number(o.entity_id),cls=Number(o.class_id);
		if(cls===47)me47[id]=hex;
		else if(cls===266)me266[id]=hex;
		else if(cls===268)me268[id]=hex;
	});
	objs.forEach(function(o){
		if(Number(o.class_id)!==84||!o.vlan_filter||!Array.isArray(o.vlan_filter.entries))return;
		var port=me47[Number(o.entity_id)];
		if(!port||byte(port,6)!==3)return;
		var iw=word(port,8),gem=null;
		if(iw!=null&&me266[iw]!=null){var ref=word(me266[iw],0);if(ref!=null&&me268[ref]!=null)gem=word(me268[ref],0);}
		if(gem==null)return;
		o.vlan_filter.entries.forEach(function(e){
			var vid=Number(e.vid!=null?e.vid:e.tci);
			if(vid&&vid!==4096&&out[vid]==null)out[vid]=gem;
		});
	});
	return out;
}

/* 组播 GEM：ME 130（Multicast GEM IW TP）里 GEM 端口号不为 0xffff 时，经 ME 268 换成
 * GEM 端口号；另外没有被任何 ME 266 引用的 ME 268 实例只可能承载组播/管理流，也计入。
 * VLAN 落到这些 GEM 上就判为 IPTV。 */
function multicastGems(data){
	var objs=(data.mib&&data.mib.value)||[],me266={},me268={},mc={},used={};
	function word(hex,off){return (hex&&hex.length>=off+4)?parseInt(hex.substr(off,4),16):null;}
	objs.forEach(function(o){
		var hex=String(o.data||'').replace(/[^0-9a-fA-F]/g,''),id=Number(o.entity_id),cls=Number(o.class_id);
		if(cls===266){var r=word(hex,0);if(r!=null)used[r]=true;me266[id]=hex;}
		else if(cls===268)me268[id]=hex;
		else if(cls===130){var g=word(hex,0);if(g!=null&&g!==65535&&me268[g]!=null){var v=word(me268[g],0);if(v!=null)mc[v]=true;}}
	});
	Object.keys(me268).forEach(function(id){
		if(used[Number(id)])return;
		var v=word(me268[id],0);
		if(v!=null&&v!==4095)mc[v]=true;   /* 4095 是默认/未使用端口，不算业务 GEM */
	});
	return mc;
}

var ROLE_TEXT={internet:'Internet',tr069:'TR-069',voip:'VoIP',iptv:'IPTV'};
var ROLE_CLASS={internet:'ok',tr069:'info',voip:'info',iptv:'warn'};

function roleText(role){
	if(!role)return E('span',{'class':'xpon-role muted'},'未探测');
	return E('span',{'class':'xpon-role '+(ROLE_CLASS[role]||'muted')},ROLE_TEXT[role]||role);
}

function runProbe(vlans){
	if(probeState.busy||!vlans.length)return;
	probeState.busy=true;probeState.error=null;repaint();
	xpon.probeVlans(vlans.map(function(v){return v.vid;})).then(function(res){
		var parsed={};
		try{parsed=JSON.parse((res&&res.result)||'{}');}catch(e){parsed={};}
		if(parsed.error)probeState.error=parsed.error;
		(parsed.vlans||[]).forEach(function(r){probeState.results[r.vid]=r;});
		probeState.busy=false;repaint();
	}).catch(function(e){probeState.busy=false;probeState.error=(e&&e.message)||String(e);repaint();});
}

function probeSection(vlans,gems,mc){
	var nodes=[E('h3',{'class':'xpon-section-title'},'OMCI + 主动 VLAN 探测')];
	if(!vlans.length){
		nodes.push(E('p',{},'暂未从 OMCI MIB 读取到业务 VLAN（ME 84 / ME 171 无条目）。'));
		return E('div',{},nodes);
	}
	var probed=Object.keys(probeState.results).length>0,hidden=0,rows=[];
	vlans.forEach(function(v){
		var r=probeState.results[v.vid],role=r?r.role:null;
		/* OMCI 组播 GEM 上承载的 VLAN 一定属于 IPTV，优先于探测结论 */
		if(gems&&mc&&gems[v.vid]!=null&&mc[gems[v.vid]])role='iptv';
		/* 探测完成后，没有识别出任何业务的 VLAN 直接隐藏，只留有用途的 */
		if(probed&&r&&!role){hidden++;return;}
		rows.push({gem:(gems&&gems[v.vid]!=null)?gems[v.vid]:'-',vid:v.vid,role:roleText(role),proto:r?text(r.proto):'-',detail:r?text(r.detail):('未探测（OMCI：'+vlanFunction(v)+'）')});
	});
	if(rows.length)
		nodes.push(table(['GEM','VLAN ID','识别角色','协议','详情'],rows,['gem','vid','role','proto','detail']));
	else
		nodes.push(E('p',{},probed?'探测完成，没有发现承载业务的 VLAN。':'暂无可显示的 VLAN。'));
	nodes.push(E('div',{'style':'margin-top:12px;display:flex;align-items:center;gap:12px;flex-wrap:wrap'},[
		E('button',{'class':'cbi-button cbi-button-action','click':function(ev){ev.preventDefault();runProbe(vlans);}},probeState.busy?'探测中，请稍候…':'立即探测 VLAN'),
		probeState.error?E('span',{'class':'xpon-note'},'探测失败：'+probeState.error):''
	]));
	nodes.push(E('p',{'class':'xpon-note'},'从 OMCI 读取候选 VLAN 并发送 PPPoE PADI + DHCP 探测，在不断开现有业务的情况下自动识别 Internet、TR-069、VoIP 和 IPTV VLAN；已在使用的 VLAN 直接读取在跑的会话，不发包。'+(hidden?('已隐藏 '+hidden+' 个无响应的 VLAN。'):'')+(probed?'探测结果仅在本页面保留，刷新后需重新探测。':'')));
	return E('div',{},nodes);
}

function runtime(data){var nodes=[hero(data),cards(data)];if(data.pon.error)nodes.unshift(E('div',{'class':'alert-message warning'},'无法读取 GPON 运行状态：%s'.format(data.pon.error)));
var vlans=vlanRows(data);
nodes.push(probeSection(vlans,gemByVlan(data),multicastGems(data)));
/* 以太网 UNI：优先使用 OMCI 上报的 UNI 列表；CTC 线路只上报 VEIP 时，
 * 后端会回退到交换机端口（lan1~lan4）的实时状态，避免出现空白。 */
var unis=(data.unis&&data.unis.value)||[];
nodes.push(E('h3',{'class':'xpon-section-title'},'以太网 UNI'));
if(data.unis&&data.unis.error)
	nodes.push(E('p',{},'无法读取以太网 UNI：%s'.format(data.unis.error)));
else if(!unis.length)
	nodes.push(E('p',{},'未读取到以太网 UNI 信息。'));
else
	nodes.push(table(['接口','启用','链路','速率'],unis.map(function(u){
		return {name:text(u.name||u.interface),enabled:flag(u.enabled),carrier:flag(u.carrier),speed:(u.speed>0)?(u.speed+' Mbps'):'-'};
	}),['name','enabled','carrier','speed']));
return E('div',{},nodes);}

return view.extend({load:snapshot,render:function(data){lastData=data;repaint=function(){var node=document.getElementById('xpon-runtime');if(node&&lastData)dom.content(node,runtime(lastData));};poll.add(function(){return snapshot().then(function(next){lastData=next;repaint();});},5);return E('div',{},[E('style',{},DASHBOARD_CSS),E('div',{id:'xpon-runtime'},runtime(data))]);},handleSaveApply:null,handleSave:null,handleReset:null});

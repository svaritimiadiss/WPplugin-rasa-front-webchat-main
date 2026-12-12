            
document.addEventListener('DOMContentLoaded', function(){
	//console.log(displayPage);
	//console.log(botAttributesPlugin);
	const rootUrl = window.location.origin;

	if(window.location.href === displayPage || displayPage==='all_pages' || displayPage===''){
		
		const scriptTag=document.createElement('script');
		scriptTag.innerHTML=`
			(function () {
				let e = document.createElement("script");
				e.setAttribute('src','${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/botContainer.js');
				document.head.appendChild(e);
				e.onload=()=>{
					window.botAttributes = botAttributesPlugin;
				};
			})();

		`
		document.body.appendChild(scriptTag);

	}
	
});

// Aggregate descriptors only. A band folder is a proxy, never a transcription of a specific player.
(function(D){
 'use strict';
 const data={"Pop_Rock":{"files":893,"bass":{"files":591,"short":0.1618,"long":0.2782,"off":0.4462,"arp":0.1132,"step":0.191,"leap":0.1988,"bend":0.0018,"leg":0.0061,"slide":0.0091,"chord":0.0142,"phrase":0.0337,"pm":0.0024},"piano":{"files":185,"short":0.2014,"long":0.3489,"off":0.4355,"arp":0.2418,"step":0.1093,"leap":0.1091,"bend":0.0002,"leg":0.0012,"slide":0.0006,"chord":0.5585,"phrase":0.0634,"pm":0.0009},"lead":{"files":514,"short":0.317,"long":0.1906,"off":0.5367,"arp":0.3396,"step":0.2716,"leap":0.2059,"bend":0.0391,"leg":0.0383,"slide":0.0261,"chord":0.1076,"phrase":0.0457,"pm":0.0057},"guitar":{"files":726,"short":0.2334,"long":0.2059,"off":0.4965,"arp":0.1164,"step":0.0686,"leap":0.0766,"bend":0.01,"leg":0.0161,"slide":0.0133,"chord":0.7041,"phrase":0.0405,"pm":0.0125},"voice":{"files":319,"short":0.1817,"long":0.3013,"off":0.4844,"arp":0.1028,"step":0.2869,"leap":0.0675,"bend":0.011,"leg":0.0122,"slide":0.0059,"chord":0.1378,"phrase":0.084,"pm":0.0004},"drums":{"files":567,"short":0.2966,"long":0.1272,"off":0.5004,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5069,"phrase":0.0,"pm":0.0},"moves":[0,0.0189,0.1576,0.0727,0.0422,0.2193,0.0042,0.2138,0.0587,0.0758,0.1166,0.0203],"keys":28,"sweep":0.1355},"Fusion_Alternative":{"files":439,"bass":{"files":354,"short":0.2697,"long":0.1664,"off":0.5212,"arp":0.0497,"step":0.1743,"leap":0.1561,"bend":0.0024,"leg":0.0091,"slide":0.0116,"chord":0.0168,"phrase":0.0286,"pm":0.0024},"piano":{"files":39,"short":0.2434,"long":0.2979,"off":0.4528,"arp":0.3795,"step":0.1994,"leap":0.1227,"bend":0.0,"leg":0.0034,"slide":0.0003,"chord":0.3669,"phrase":0.0703,"pm":0.0},"lead":{"files":189,"short":0.3094,"long":0.2088,"off":0.5199,"arp":0.2057,"step":0.2426,"leap":0.2114,"bend":0.0204,"leg":0.0391,"slide":0.0175,"chord":0.0866,"phrase":0.0406,"pm":0.0021},"guitar":{"files":387,"short":0.3224,"long":0.1448,"off":0.5454,"arp":0.069,"step":0.066,"leap":0.0656,"bend":0.0056,"leg":0.0123,"slide":0.0144,"chord":0.7189,"phrase":0.0286,"pm":0.0175},"voice":{"files":61,"short":0.122,"long":0.3668,"off":0.4517,"arp":0.0704,"step":0.2906,"leap":0.0678,"bend":0.0186,"leg":0.0051,"slide":0.0079,"chord":0.1245,"phrase":0.0761,"pm":0.0},"drums":{"files":336,"short":0.4126,"long":0.0911,"off":0.548,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4911,"phrase":0.0,"pm":0.0},"moves":[0,0.026,0.1193,0.0926,0.0672,0.1701,0.0071,0.2067,0.0919,0.0903,0.0958,0.0329],"keys":8,"sweep":0.1145},"Competitions":{"files":184,"bass":{"files":159,"short":0.3512,"long":0.1293,"off":0.5526,"arp":0.0985,"step":0.1718,"leap":0.156,"bend":0.0008,"leg":0.0043,"slide":0.0068,"chord":0.0263,"phrase":0.0096,"pm":0.0016},"piano":{"files":42,"short":0.3064,"long":0.0905,"off":0.5556,"arp":0.5868,"step":0.1734,"leap":0.2832,"bend":0.0011,"leg":0.0016,"slide":0.0016,"chord":0.2793,"phrase":0.0323,"pm":0.0093},"lead":{"files":123,"short":0.4414,"long":0.1116,"off":0.5953,"arp":0.3341,"step":0.271,"leap":0.2477,"bend":0.0177,"leg":0.0285,"slide":0.0086,"chord":0.0984,"phrase":0.0228,"pm":0.0142},"guitar":{"files":152,"short":0.3745,"long":0.1326,"off":0.5553,"arp":0.1258,"step":0.0952,"leap":0.105,"bend":0.0044,"leg":0.0093,"slide":0.0059,"chord":0.5635,"phrase":0.0288,"pm":0.0147},"voice":{"files":42,"short":0.0862,"long":0.4832,"off":0.3498,"arp":0.0537,"step":0.2639,"leap":0.0866,"bend":0.0065,"leg":0.0004,"slide":0.0084,"chord":0.302,"phrase":0.0564,"pm":0.0},"drums":{"files":161,"short":0.5388,"long":0.0605,"off":0.6202,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4788,"phrase":0.0,"pm":0.0},"moves":[0,0.0434,0.1544,0.0733,0.0704,0.1391,0.0059,0.1535,0.1048,0.0733,0.1346,0.0471],"keys":5,"sweep":0.2751},"TV_Movie_Games":{"files":381,"bass":{"files":247,"short":0.2386,"long":0.202,"off":0.4882,"arp":0.0934,"step":0.1672,"leap":0.198,"bend":0.0001,"leg":0.0034,"slide":0.0026,"chord":0.013,"phrase":0.0453,"pm":0.0001},"piano":{"files":80,"short":0.2506,"long":0.2671,"off":0.4703,"arp":0.4968,"step":0.1992,"leap":0.194,"bend":0.0007,"leg":0.0045,"slide":0.0001,"chord":0.3063,"phrase":0.0496,"pm":0.0022},"lead":{"files":198,"short":0.307,"long":0.2309,"off":0.5123,"arp":0.2877,"step":0.272,"leap":0.2049,"bend":0.0136,"leg":0.0189,"slide":0.0073,"chord":0.0788,"phrase":0.0346,"pm":0.0165},"guitar":{"files":221,"short":0.2214,"long":0.1992,"off":0.5015,"arp":0.0802,"step":0.0649,"leap":0.0656,"bend":0.0049,"leg":0.0094,"slide":0.0045,"chord":0.6766,"phrase":0.0575,"pm":0.0372},"voice":{"files":57,"short":0.1018,"long":0.5079,"off":0.3469,"arp":0.0592,"step":0.2768,"leap":0.0699,"bend":0.0075,"leg":0.0001,"slide":0.0031,"chord":0.2392,"phrase":0.0849,"pm":0.0},"drums":{"files":260,"short":0.4024,"long":0.1221,"off":0.5334,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4621,"phrase":0.0,"pm":0.0},"moves":[0,0.0374,0.1662,0.0716,0.0492,0.1996,0.0062,0.1863,0.0733,0.0728,0.0974,0.04],"keys":5,"sweep":0.1174},"Christian":{"files":70,"bass":{"files":34,"short":0.1582,"long":0.2773,"off":0.4401,"arp":0.0542,"step":0.1488,"leap":0.1604,"bend":0.0001,"leg":0.0035,"slide":0.0089,"chord":0.014,"phrase":0.0169,"pm":0.0077},"piano":{"files":7,"short":0.1615,"long":0.3658,"off":0.3933,"arp":0.2614,"step":0.1428,"leap":0.0764,"bend":0.003,"leg":0.0102,"slide":0.0,"chord":0.4557,"phrase":0.0738,"pm":0.0},"lead":{"files":28,"short":0.2861,"long":0.182,"off":0.518,"arp":0.4657,"step":0.2065,"leap":0.32,"bend":0.0042,"leg":0.0146,"slide":0.0219,"chord":0.0617,"phrase":0.0336,"pm":0.0043},"guitar":{"files":61,"short":0.2102,"long":0.2785,"off":0.4483,"arp":0.0937,"step":0.0543,"leap":0.0804,"bend":0.0045,"leg":0.013,"slide":0.0075,"chord":0.7136,"phrase":0.0593,"pm":0.0132},"voice":{"files":12,"short":0.1806,"long":0.3723,"off":0.4115,"arp":0.0758,"step":0.2957,"leap":0.0507,"bend":0.0429,"leg":0.0121,"slide":0.0018,"chord":0.1738,"phrase":0.0732,"pm":0.0},"drums":{"files":28,"short":0.3338,"long":0.2593,"off":0.4394,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.406,"phrase":0.0,"pm":0.0},"moves":[0,0.0179,0.1214,0.0479,0.0571,0.2622,0.0015,0.2508,0.0601,0.0506,0.1153,0.0152],"keys":0,"sweep":0.1053},"Classic":{"files":469,"bass":{"files":61,"short":0.2131,"long":0.2407,"off":0.4381,"arp":0.2362,"step":0.2001,"leap":0.3059,"bend":0.0,"leg":0.0152,"slide":0.0023,"chord":0.0851,"phrase":0.0679,"pm":0.0048},"piano":{"files":43,"short":0.2949,"long":0.2146,"off":0.4808,"arp":0.4479,"step":0.2086,"leap":0.175,"bend":0.0,"leg":0.0055,"slide":0.0008,"chord":0.3491,"phrase":0.0644,"pm":0.0},"lead":{"files":166,"short":0.4154,"long":0.1581,"off":0.5513,"arp":0.46,"step":0.3112,"leap":0.2717,"bend":0.002,"leg":0.0275,"slide":0.0027,"chord":0.0788,"phrase":0.036,"pm":0.0017},"guitar":{"files":306,"short":0.2717,"long":0.2119,"off":0.484,"arp":0.2101,"step":0.146,"leap":0.1528,"bend":0.0003,"leg":0.0254,"slide":0.0067,"chord":0.4792,"phrase":0.085,"pm":0.0026},"voice":{"files":8,"short":0.065,"long":0.6221,"off":0.2532,"arp":0.0615,"step":0.303,"leap":0.1166,"bend":0.0,"leg":0.0094,"slide":0.0014,"chord":0.2473,"phrase":0.0557,"pm":0.0},"drums":{"files":39,"short":0.3657,"long":0.1528,"off":0.5126,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.458,"phrase":0.0,"pm":0.0},"moves":[0,0.021,0.1036,0.0419,0.039,0.3234,0.0084,0.2322,0.0542,0.0621,0.0886,0.0256],"keys":27,"sweep":0.1581},"Compositions":{"files":399,"bass":{"files":314,"short":0.3313,"long":0.1726,"off":0.5269,"arp":0.08,"step":0.1709,"leap":0.1656,"bend":0.0009,"leg":0.0047,"slide":0.0112,"chord":0.0276,"phrase":0.0183,"pm":0.0008},"piano":{"files":69,"short":0.324,"long":0.1752,"off":0.5319,"arp":0.5957,"step":0.1712,"leap":0.2621,"bend":0.0005,"leg":0.0019,"slide":0.0002,"chord":0.2758,"phrase":0.0457,"pm":0.0},"lead":{"files":222,"short":0.4278,"long":0.1493,"off":0.5684,"arp":0.303,"step":0.2596,"leap":0.2176,"bend":0.015,"leg":0.0197,"slide":0.0101,"chord":0.1137,"phrase":0.0244,"pm":0.0087},"guitar":{"files":316,"short":0.3608,"long":0.1549,"off":0.54,"arp":0.1036,"step":0.0751,"leap":0.0923,"bend":0.0051,"leg":0.0075,"slide":0.0066,"chord":0.6297,"phrase":0.0367,"pm":0.0107},"voice":{"files":58,"short":0.1171,"long":0.4754,"off":0.3575,"arp":0.0646,"step":0.2403,"leap":0.0765,"bend":0.0032,"leg":0.0038,"slide":0.0015,"chord":0.3219,"phrase":0.061,"pm":0.0},"drums":{"files":331,"short":0.472,"long":0.1018,"off":0.5683,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4796,"phrase":0.0,"pm":0.0},"moves":[0,0.0365,0.1365,0.0765,0.0722,0.1445,0.0082,0.1635,0.1016,0.0716,0.1366,0.0522],"keys":5,"sweep":0.1519},"Neo_Metal_Indus":{"files":399,"bass":{"files":329,"short":0.3641,"long":0.1398,"off":0.5584,"arp":0.0434,"step":0.1895,"leap":0.1406,"bend":0.0018,"leg":0.0071,"slide":0.0106,"chord":0.0196,"phrase":0.028,"pm":0.0021},"piano":{"files":27,"short":0.1465,"long":0.3875,"off":0.3884,"arp":0.3849,"step":0.1653,"leap":0.1663,"bend":0.0002,"leg":0.0012,"slide":0.0009,"chord":0.4021,"phrase":0.0583,"pm":0.0},"lead":{"files":129,"short":0.3787,"long":0.1584,"off":0.5752,"arp":0.2252,"step":0.2134,"leap":0.2635,"bend":0.0146,"leg":0.0138,"slide":0.0131,"chord":0.0751,"phrase":0.0454,"pm":0.039},"guitar":{"files":354,"short":0.3587,"long":0.1552,"off":0.5494,"arp":0.048,"step":0.0566,"leap":0.0635,"bend":0.0062,"leg":0.0103,"slide":0.0135,"chord":0.7145,"phrase":0.0267,"pm":0.0393},"voice":{"files":44,"short":0.1893,"long":0.3799,"off":0.444,"arp":0.0957,"step":0.2279,"leap":0.109,"bend":0.0247,"leg":0.0037,"slide":0.0113,"chord":0.1129,"phrase":0.0854,"pm":0.0},"drums":{"files":318,"short":0.5074,"long":0.0958,"off":0.5631,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4791,"phrase":0.0,"pm":0.0},"moves":[0,0.0595,0.1047,0.0944,0.0793,0.1365,0.0166,0.1533,0.0955,0.0927,0.1114,0.056],"keys":2,"sweep":0.1692},"Flamenco":{"files":121,"bass":{"files":14,"short":0.1486,"long":0.4724,"off":0.3527,"arp":0.1038,"step":0.1643,"leap":0.3245,"bend":0.0,"leg":0.0,"slide":0.0013,"chord":0.0071,"phrase":0.0328,"pm":0.0},"lead":{"files":59,"short":0.433,"long":0.0884,"off":0.6135,"arp":0.4804,"step":0.3958,"leap":0.2033,"bend":0.0005,"leg":0.0363,"slide":0.0048,"chord":0.0804,"phrase":0.032,"pm":0.0},"guitar":{"files":93,"short":0.3723,"long":0.143,"off":0.5663,"arp":0.248,"step":0.1522,"leap":0.133,"bend":0.0,"leg":0.0334,"slide":0.0026,"chord":0.543,"phrase":0.0518,"pm":0.0007},"voice":{"files":4,"short":0.1974,"long":0.2184,"off":0.4782,"arp":0.0279,"step":0.3701,"leap":0.0544,"bend":0.0,"leg":0.0051,"slide":0.0147,"chord":0.0233,"phrase":0.0466,"pm":0.0},"drums":{"files":23,"short":0.2821,"long":0.3009,"off":0.472,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.364,"phrase":0.0,"pm":0.0},"moves":[0,0.0343,0.0985,0.0372,0.0255,0.321,0.0027,0.1846,0.0501,0.055,0.1165,0.0747],"keys":7,"sweep":0.0125},"Rap_Hip_Hop":{"files":51,"bass":{"files":38,"short":0.2862,"long":0.2821,"off":0.4714,"arp":0.1117,"step":0.2343,"leap":0.1685,"bend":0.0005,"leg":0.0315,"slide":0.0187,"chord":0.0308,"phrase":0.1584,"pm":0.0},"piano":{"files":8,"short":0.2426,"long":0.3006,"off":0.4026,"arp":0.3257,"step":0.1353,"leap":0.1318,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.3848,"phrase":0.1389,"pm":0.0},"lead":{"files":25,"short":0.3528,"long":0.1745,"off":0.5847,"arp":0.2956,"step":0.3556,"leap":0.2713,"bend":0.0056,"leg":0.05,"slide":0.0119,"chord":0.0589,"phrase":0.048,"pm":0.0073},"guitar":{"files":22,"short":0.5604,"long":0.1092,"off":0.6173,"arp":0.0625,"step":0.0762,"leap":0.051,"bend":0.0041,"leg":0.0223,"slide":0.0192,"chord":0.643,"phrase":0.0614,"pm":0.0009},"voice":{"files":9,"short":0.1743,"long":0.5499,"off":0.3046,"arp":0.0118,"step":0.1414,"leap":0.0834,"bend":0.0523,"leg":0.0318,"slide":0.001,"chord":0.3373,"phrase":0.122,"pm":0.0},"drums":{"files":44,"short":0.3501,"long":0.1055,"off":0.5359,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5102,"phrase":0.0,"pm":0.0},"moves":[0,0.0182,0.1657,0.0394,0.0646,0.2323,0.002,0.198,0.0576,0.0101,0.1677,0.0444],"keys":1,"sweep":0.0167},"Picking":{"files":238,"bass":{"files":21,"short":0.0185,"long":0.6768,"off":0.1888,"arp":0.0756,"step":0.1883,"leap":0.3791,"bend":0.0002,"leg":0.0097,"slide":0.0055,"chord":0.0077,"phrase":0.0743,"pm":0.0181},"piano":{"files":6,"short":0.2078,"long":0.2588,"off":0.4654,"arp":0.4264,"step":0.0976,"leap":0.2445,"bend":0.0,"leg":0.0011,"slide":0.0,"chord":0.4299,"phrase":0.0622,"pm":0.0},"lead":{"files":73,"short":0.1659,"long":0.1761,"off":0.4794,"arp":0.5699,"step":0.2338,"leap":0.3719,"bend":0.0026,"leg":0.036,"slide":0.0152,"chord":0.0824,"phrase":0.0373,"pm":0.0005},"guitar":{"files":190,"short":0.1283,"long":0.2301,"off":0.4404,"arp":0.3138,"step":0.0927,"leap":0.2429,"bend":0.0024,"leg":0.0415,"slide":0.0153,"chord":0.4491,"phrase":0.1047,"pm":0.0041},"voice":{"files":9,"short":0.1682,"long":0.3257,"off":0.4828,"arp":0.1726,"step":0.2635,"leap":0.0822,"bend":0.0542,"leg":0.0085,"slide":0.0026,"chord":0.2035,"phrase":0.0766,"pm":0.0},"drums":{"files":20,"short":0.2839,"long":0.158,"off":0.4841,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4148,"phrase":0.0,"pm":0.0},"moves":[0,0.0211,0.1133,0.0607,0.053,0.2933,0.0054,0.2123,0.0513,0.0791,0.0903,0.0202],"keys":1,"sweep":0.0},"Blues_Jazz":{"files":874,"bass":{"files":376,"short":0.2155,"long":0.3223,"off":0.441,"arp":0.2408,"step":0.2476,"leap":0.2423,"bend":0.0019,"leg":0.0116,"slide":0.0084,"chord":0.0412,"phrase":0.047,"pm":0.0024},"piano":{"files":88,"short":0.2211,"long":0.3648,"off":0.4235,"arp":0.2484,"step":0.1397,"leap":0.0835,"bend":0.0001,"leg":0.0013,"slide":0.002,"chord":0.5829,"phrase":0.0662,"pm":0.0},"lead":{"files":396,"short":0.3085,"long":0.1979,"off":0.5297,"arp":0.4154,"step":0.3427,"leap":0.1782,"bend":0.0342,"leg":0.0406,"slide":0.0243,"chord":0.0776,"phrase":0.0513,"pm":0.0036},"guitar":{"files":627,"short":0.1698,"long":0.262,"off":0.4338,"arp":0.1802,"step":0.0936,"leap":0.1133,"bend":0.012,"leg":0.0178,"slide":0.0144,"chord":0.5873,"phrase":0.0944,"pm":0.0068},"voice":{"files":89,"short":0.1785,"long":0.2878,"off":0.4844,"arp":0.1365,"step":0.2639,"leap":0.0709,"bend":0.0105,"leg":0.0048,"slide":0.0155,"chord":0.189,"phrase":0.0886,"pm":0.0027},"drums":{"files":296,"short":0.349,"long":0.149,"off":0.4892,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4536,"phrase":0.0,"pm":0.0},"moves":[0,0.0166,0.1129,0.0712,0.0417,0.2694,0.0067,0.2251,0.0517,0.0732,0.1046,0.0268],"keys":20,"sweep":0.1545,"walk":4279,"bassBars":33023,"approach":4546,"chordBars":53896,"syncChords":33817,"ii":467,"blues12":171},"Punk_Grunge":{"files":398,"bass":{"files":335,"short":0.2414,"long":0.115,"off":0.5316,"arp":0.0434,"step":0.1238,"leap":0.116,"bend":0.0004,"leg":0.0039,"slide":0.0072,"chord":0.0091,"phrase":0.0203,"pm":0.0015},"piano":{"files":10,"short":0.1876,"long":0.2708,"off":0.464,"arp":0.4199,"step":0.3173,"leap":0.1418,"bend":0.0024,"leg":0.0071,"slide":0.0,"chord":0.2011,"phrase":0.0605,"pm":0.0},"lead":{"files":144,"short":0.2174,"long":0.1856,"off":0.5016,"arp":0.1998,"step":0.2209,"leap":0.2041,"bend":0.0255,"leg":0.0156,"slide":0.0172,"chord":0.1645,"phrase":0.0304,"pm":0.0102},"guitar":{"files":386,"short":0.2678,"long":0.1302,"off":0.5385,"arp":0.0358,"step":0.0358,"leap":0.0411,"bend":0.0025,"leg":0.0055,"slide":0.0096,"chord":0.8257,"phrase":0.018,"pm":0.0301},"voice":{"files":59,"short":0.0797,"long":0.4039,"off":0.4236,"arp":0.0425,"step":0.2809,"leap":0.0646,"bend":0.0037,"leg":0.0031,"slide":0.0015,"chord":0.1219,"phrase":0.0846,"pm":0.0},"drums":{"files":330,"short":0.3447,"long":0.0925,"off":0.5309,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5637,"phrase":0.0,"pm":0.0},"moves":[0,0.0297,0.1575,0.0635,0.0614,0.18,0.0068,0.2163,0.0858,0.0628,0.11,0.0262],"keys":1,"sweep":0.1266},"World_Music":{"files":391,"bass":{"files":177,"short":0.1835,"long":0.3562,"off":0.4108,"arp":0.0859,"step":0.1854,"leap":0.2561,"bend":0.0001,"leg":0.0042,"slide":0.0101,"chord":0.0087,"phrase":0.0413,"pm":0.0013},"piano":{"files":67,"short":0.1621,"long":0.2885,"off":0.4538,"arp":0.3434,"step":0.1676,"leap":0.1635,"bend":0.0,"leg":0.0027,"slide":0.0,"chord":0.4137,"phrase":0.0613,"pm":0.0},"lead":{"files":166,"short":0.2395,"long":0.2281,"off":0.5024,"arp":0.3679,"step":0.2777,"leap":0.2576,"bend":0.0097,"leg":0.0107,"slide":0.0123,"chord":0.0594,"phrase":0.0405,"pm":0.0077},"guitar":{"files":296,"short":0.2065,"long":0.2259,"off":0.4706,"arp":0.1369,"step":0.0573,"leap":0.1167,"bend":0.0015,"leg":0.0105,"slide":0.0053,"chord":0.6407,"phrase":0.074,"pm":0.0138},"voice":{"files":115,"short":0.1781,"long":0.2815,"off":0.478,"arp":0.101,"step":0.329,"leap":0.0612,"bend":0.0035,"leg":0.0053,"slide":0.0053,"chord":0.1111,"phrase":0.0796,"pm":0.0001},"drums":{"files":166,"short":0.3532,"long":0.1529,"off":0.5027,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4813,"phrase":0.0,"pm":0.0},"moves":[0,0.0227,0.1365,0.0627,0.0388,0.2652,0.0032,0.2169,0.0564,0.079,0.0978,0.0206],"keys":12,"sweep":0.1236},"@clapton":{"files":46,"bass":{"files":23,"short":0.1763,"long":0.3103,"off":0.4578,"arp":0.21,"step":0.3254,"leap":0.1628,"bend":0.0025,"leg":0.0099,"slide":0.0103,"chord":0.0034,"phrase":0.0552,"pm":0.0},"piano":{"files":4,"short":0.4487,"long":0.1698,"off":0.6023,"arp":0.5041,"step":0.1994,"leap":0.1374,"bend":0.0004,"leg":0.0,"slide":0.0,"chord":0.4127,"phrase":0.0926,"pm":0.0},"lead":{"files":27,"short":0.3167,"long":0.154,"off":0.5502,"arp":0.4548,"step":0.2683,"leap":0.2028,"bend":0.0754,"leg":0.0597,"slide":0.0237,"chord":0.0819,"phrase":0.0572,"pm":0.0011},"guitar":{"files":37,"short":0.1925,"long":0.1734,"off":0.5077,"arp":0.2052,"step":0.1424,"leap":0.0927,"bend":0.0219,"leg":0.0264,"slide":0.0253,"chord":0.5278,"phrase":0.0607,"pm":0.0073},"voice":{"files":8,"short":0.2503,"long":0.2375,"off":0.5513,"arp":0.179,"step":0.3322,"leap":0.071,"bend":0.0,"leg":0.0477,"slide":0.0494,"chord":0.0673,"phrase":0.1254,"pm":0.0},"drums":{"files":21,"short":0.3198,"long":0.1374,"off":0.529,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4545,"phrase":0.0,"pm":0.0},"moves":[0,0.0041,0.1611,0.0812,0.0068,0.2275,0.0,0.2424,0.0237,0.063,0.1638,0.0264],"keys":2,"sweep":0.2914,"walk":102,"bassBars":1076,"approach":190,"chordBars":1200,"syncChords":651,"ii":15,"blues12":9},"Hard_Heavy":{"files":954,"bass":{"files":673,"short":0.2811,"long":0.1636,"off":0.5219,"arp":0.0774,"step":0.1817,"leap":0.1402,"bend":0.0017,"leg":0.007,"slide":0.0074,"chord":0.0118,"phrase":0.0245,"pm":0.002},"piano":{"files":71,"short":0.233,"long":0.2682,"off":0.4666,"arp":0.4009,"step":0.1719,"leap":0.159,"bend":0.0012,"leg":0.0038,"slide":0.0012,"chord":0.4178,"phrase":0.0506,"pm":0.0},"lead":{"files":589,"short":0.4363,"long":0.1427,"off":0.5894,"arp":0.3464,"step":0.3043,"leap":0.2158,"bend":0.0374,"leg":0.0703,"slide":0.0203,"chord":0.0966,"phrase":0.0303,"pm":0.0162},"guitar":{"files":773,"short":0.3079,"long":0.1701,"off":0.533,"arp":0.1158,"step":0.0991,"leap":0.0973,"bend":0.009,"leg":0.0219,"slide":0.0135,"chord":0.5764,"phrase":0.047,"pm":0.0453},"voice":{"files":172,"short":0.1586,"long":0.3853,"off":0.4322,"arp":0.0708,"step":0.2858,"leap":0.0564,"bend":0.0177,"leg":0.0084,"slide":0.0064,"chord":0.1993,"phrase":0.0771,"pm":0.0},"drums":{"files":662,"short":0.3768,"long":0.1078,"off":0.5361,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5016,"phrase":0.0,"pm":0.0},"moves":[0,0.0294,0.1509,0.0756,0.0542,0.1737,0.0065,0.191,0.0839,0.0803,0.1208,0.0336],"keys":34,"sweep":0.1843},"@may":{"files":30,"bass":{"files":21,"short":0.2609,"long":0.2729,"off":0.4572,"arp":0.1702,"step":0.2118,"leap":0.2084,"bend":0.0,"leg":0.0081,"slide":0.0076,"chord":0.0033,"phrase":0.0258,"pm":0.0004},"piano":{"files":16,"short":0.1928,"long":0.3425,"off":0.4389,"arp":0.1755,"step":0.0423,"leap":0.1252,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.6482,"phrase":0.0589,"pm":0.0},"lead":{"files":25,"short":0.3449,"long":0.2861,"off":0.5077,"arp":0.2114,"step":0.3773,"leap":0.1105,"bend":0.0612,"leg":0.0548,"slide":0.0191,"chord":0.0975,"phrase":0.0681,"pm":0.0044},"guitar":{"files":21,"short":0.2577,"long":0.2783,"off":0.475,"arp":0.1436,"step":0.1089,"leap":0.095,"bend":0.005,"leg":0.0164,"slide":0.0061,"chord":0.6173,"phrase":0.0695,"pm":0.0245},"voice":{"files":18,"short":0.1658,"long":0.3402,"off":0.4515,"arp":0.0761,"step":0.2318,"leap":0.0534,"bend":0.0052,"leg":0.0067,"slide":0.0053,"chord":0.3347,"phrase":0.0793,"pm":0.0},"drums":{"files":24,"short":0.5527,"long":0.0834,"off":0.5775,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4789,"phrase":0.0,"pm":0.0},"moves":[0,0.0117,0.1153,0.0505,0.0333,0.2919,0.0081,0.173,0.064,0.1297,0.1108,0.0117],"keys":4,"sweep":0.1057},"Jazz":{"files":260,"bass":{"files":139,"short":0.2235,"long":0.3456,"off":0.4359,"arp":0.3443,"step":0.2783,"leap":0.2959,"bend":0.0019,"leg":0.0153,"slide":0.0095,"chord":0.0647,"phrase":0.0435,"pm":0.0},"piano":{"files":40,"short":0.173,"long":0.385,"off":0.4083,"arp":0.22,"step":0.1255,"leap":0.0699,"bend":0.0,"leg":0.0021,"slide":0.0001,"chord":0.6239,"phrase":0.0833,"pm":0.0},"lead":{"files":135,"short":0.2947,"long":0.1788,"off":0.5337,"arp":0.4763,"step":0.4127,"leap":0.1542,"bend":0.0036,"leg":0.0302,"slide":0.0183,"chord":0.0504,"phrase":0.043,"pm":0.0001},"guitar":{"files":153,"short":0.1039,"long":0.4013,"off":0.3021,"arp":0.1164,"step":0.0911,"leap":0.0652,"bend":0.0004,"leg":0.0061,"slide":0.0077,"chord":0.6071,"phrase":0.1617,"pm":0.0068},"voice":{"files":11,"short":0.105,"long":0.4989,"off":0.3509,"arp":0.223,"step":0.2676,"leap":0.1302,"bend":0.014,"leg":0.0012,"slide":0.0186,"chord":0.2162,"phrase":0.0932,"pm":0.0},"drums":{"files":79,"short":0.3468,"long":0.137,"off":0.4671,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4051,"phrase":0.0,"pm":0.0},"moves":[0,0.0282,0.1017,0.0642,0.0476,0.286,0.0166,0.171,0.0557,0.0786,0.102,0.0483],"keys":9,"sweep":0.0557,"walk":1648,"bassBars":12517,"approach":2256,"chordBars":15334,"syncChords":7190,"ii":186,"blues12":8},"@benson":{"files":7,"lead":{"files":5,"short":0.7407,"long":0.0521,"off":0.7141,"arp":0.6155,"step":0.3392,"leap":0.1504,"bend":0.0085,"leg":0.0488,"slide":0.0372,"chord":0.0927,"phrase":0.0441,"pm":0.0014},"guitar":{"files":4,"short":0.5138,"long":0.0954,"off":0.579,"arp":0.1233,"step":0.078,"leap":0.0286,"bend":0.0028,"leg":0.0091,"slide":0.0161,"chord":0.7351,"phrase":0.053,"pm":0.0},"moves":[0,0.0205,0.0685,0.0548,0.0479,0.2877,0.0274,0.226,0.0822,0.0616,0.0753,0.0479],"keys":2,"sweep":0.3125,"walk":0,"bassBars":245,"approach":65,"chordBars":697,"syncChords":579,"ii":2,"blues12":0},"Other":{"files":395,"bass":{"files":221,"short":0.1706,"long":0.2598,"off":0.4653,"arp":0.0982,"step":0.19,"leap":0.2109,"bend":0.0006,"leg":0.0069,"slide":0.0063,"chord":0.0147,"phrase":0.0426,"pm":0.0026},"piano":{"files":66,"short":0.1902,"long":0.3406,"off":0.4127,"arp":0.4155,"step":0.2261,"leap":0.1415,"bend":0.0,"leg":0.0055,"slide":0.0007,"chord":0.3173,"phrase":0.0705,"pm":0.0001},"lead":{"files":175,"short":0.2496,"long":0.2069,"off":0.5017,"arp":0.3306,"step":0.2964,"leap":0.2211,"bend":0.0091,"leg":0.0211,"slide":0.0163,"chord":0.04,"phrase":0.0411,"pm":0.003},"guitar":{"files":279,"short":0.2267,"long":0.2549,"off":0.4707,"arp":0.0787,"step":0.0569,"leap":0.0667,"bend":0.0022,"leg":0.0106,"slide":0.0069,"chord":0.7396,"phrase":0.044,"pm":0.0093},"voice":{"files":79,"short":0.1447,"long":0.3583,"off":0.4415,"arp":0.0809,"step":0.3462,"leap":0.0819,"bend":0.0101,"leg":0.0052,"slide":0.0014,"chord":0.0977,"phrase":0.0775,"pm":0.0},"drums":{"files":220,"short":0.3613,"long":0.1256,"off":0.5197,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4886,"phrase":0.0,"pm":0.0},"moves":[0,0.0381,0.1479,0.0551,0.0517,0.2136,0.0041,0.2109,0.0771,0.069,0.0974,0.0351],"keys":9,"sweep":0.0891},"@satriani":{"files":32,"bass":{"files":21,"short":0.395,"long":0.1347,"off":0.555,"arp":0.0563,"step":0.1369,"leap":0.1127,"bend":0.0,"leg":0.0106,"slide":0.0049,"chord":0.0103,"phrase":0.0392,"pm":0.0},"lead":{"files":28,"short":0.5105,"long":0.1171,"off":0.6265,"arp":0.2979,"step":0.3104,"leap":0.2317,"bend":0.0595,"leg":0.1283,"slide":0.0305,"chord":0.0949,"phrase":0.0344,"pm":0.0211},"guitar":{"files":24,"short":0.2939,"long":0.159,"off":0.5436,"arp":0.15,"step":0.0588,"leap":0.1433,"bend":0.0093,"leg":0.0142,"slide":0.0172,"chord":0.5355,"phrase":0.0646,"pm":0.0095},"drums":{"files":23,"short":0.4976,"long":0.0886,"off":0.5371,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4755,"phrase":0.0,"pm":0.0},"moves":[0,0.0165,0.1149,0.0645,0.0711,0.2107,0.0107,0.2413,0.095,0.0669,0.0868,0.0215],"keys":0,"sweep":0.0672},"@vanhalen":{"files":31,"bass":{"files":13,"short":0.3252,"long":0.0765,"off":0.5704,"arp":0.0973,"step":0.1414,"leap":0.1246,"bend":0.0001,"leg":0.002,"slide":0.002,"chord":0.0191,"phrase":0.0136,"pm":0.0},"lead":{"files":21,"short":0.4657,"long":0.1029,"off":0.6213,"arp":0.3825,"step":0.2606,"leap":0.2574,"bend":0.0731,"leg":0.1401,"slide":0.0495,"chord":0.0885,"phrase":0.0273,"pm":0.0011},"guitar":{"files":24,"short":0.342,"long":0.1622,"off":0.5489,"arp":0.1719,"step":0.1115,"leap":0.1405,"bend":0.0289,"leg":0.0613,"slide":0.0293,"chord":0.4712,"phrase":0.0774,"pm":0.0393},"voice":{"files":9,"short":0.1836,"long":0.3095,"off":0.4589,"arp":0.0887,"step":0.1887,"leap":0.0693,"bend":0.0,"leg":0.0035,"slide":0.0086,"chord":0.2648,"phrase":0.0784,"pm":0.0},"drums":{"files":13,"short":0.4145,"long":0.0346,"off":0.554,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.505,"phrase":0.0,"pm":0.0},"moves":[0,0.0103,0.1211,0.0945,0.0637,0.2053,0.0062,0.1838,0.0554,0.1027,0.1417,0.0154],"keys":5,"sweep":0.1103},"@mayer":{"files":25,"lead":{"files":8,"short":0.2479,"long":0.1275,"off":0.5256,"arp":0.6904,"step":0.2197,"leap":0.3746,"bend":0.0,"leg":0.0384,"slide":0.0029,"chord":0.1066,"phrase":0.0458,"pm":0.0},"guitar":{"files":23,"short":0.3304,"long":0.132,"off":0.5424,"arp":0.0772,"step":0.0378,"leap":0.0532,"bend":0.0002,"leg":0.018,"slide":0.0131,"chord":0.7767,"phrase":0.0578,"pm":0.032},"drums":{"files":4,"short":0.2564,"long":0.0555,"off":0.4727,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4401,"phrase":0.0,"pm":0.0},"moves":[0,0.0041,0.1127,0.0697,0.0451,0.2541,0.0041,0.291,0.043,0.0594,0.1107,0.0061],"keys":0,"sweep":0.0},"Progressive":{"files":222,"bass":{"files":163,"short":0.3237,"long":0.1877,"off":0.5245,"arp":0.1659,"step":0.2136,"leap":0.1987,"bend":0.0009,"leg":0.0077,"slide":0.0078,"chord":0.0329,"phrase":0.034,"pm":0.0039},"piano":{"files":57,"short":0.3006,"long":0.2397,"off":0.5101,"arp":0.5414,"step":0.2063,"leap":0.2344,"bend":0.0001,"leg":0.0014,"slide":0.002,"chord":0.3222,"phrase":0.0462,"pm":0.0017},"lead":{"files":137,"short":0.4727,"long":0.1442,"off":0.5967,"arp":0.4714,"step":0.3439,"leap":0.2803,"bend":0.0131,"leg":0.0432,"slide":0.015,"chord":0.054,"phrase":0.0242,"pm":0.0092},"guitar":{"files":138,"short":0.3484,"long":0.1898,"off":0.5388,"arp":0.1566,"step":0.1252,"leap":0.1181,"bend":0.0062,"leg":0.0157,"slide":0.0051,"chord":0.5745,"phrase":0.0368,"pm":0.0385},"voice":{"files":23,"short":0.1121,"long":0.5739,"off":0.3214,"arp":0.0843,"step":0.2807,"leap":0.0505,"bend":0.0137,"leg":0.0,"slide":0.0015,"chord":0.2715,"phrase":0.0679,"pm":0.0},"drums":{"files":148,"short":0.4926,"long":0.0836,"off":0.5891,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4595,"phrase":0.0,"pm":0.0},"moves":[0,0.0277,0.1463,0.0738,0.0741,0.1696,0.0123,0.1499,0.0881,0.0731,0.1387,0.0464],"keys":5,"sweep":0.1847},"Melodic_Metal":{"files":400,"bass":{"files":312,"short":0.3763,"long":0.1405,"off":0.5473,"arp":0.033,"step":0.1329,"leap":0.0983,"bend":0.0004,"leg":0.003,"slide":0.0039,"chord":0.0071,"phrase":0.0151,"pm":0.0006},"piano":{"files":75,"short":0.3122,"long":0.2219,"off":0.5068,"arp":0.549,"step":0.195,"leap":0.2156,"bend":0.0003,"leg":0.0058,"slide":0.0002,"chord":0.282,"phrase":0.0619,"pm":0.0027},"lead":{"files":283,"short":0.4727,"long":0.1197,"off":0.5934,"arp":0.332,"step":0.2816,"leap":0.2137,"bend":0.0126,"leg":0.0384,"slide":0.0066,"chord":0.0794,"phrase":0.0241,"pm":0.032},"guitar":{"files":307,"short":0.3678,"long":0.1816,"off":0.5305,"arp":0.0828,"step":0.0843,"leap":0.0765,"bend":0.0022,"leg":0.0114,"slide":0.0063,"chord":0.5391,"phrase":0.0366,"pm":0.0842},"voice":{"files":100,"short":0.0775,"long":0.5437,"off":0.3284,"arp":0.0493,"step":0.3006,"leap":0.0586,"bend":0.0097,"leg":0.0033,"slide":0.005,"chord":0.2634,"phrase":0.0581,"pm":0.0},"drums":{"files":324,"short":0.5197,"long":0.0985,"off":0.5847,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4986,"phrase":0.0,"pm":0.0},"moves":[0,0.0368,0.1575,0.0638,0.0624,0.1569,0.0115,0.1644,0.0988,0.0766,0.1318,0.0394],"keys":11,"sweep":0.2266},"Country_Folk":{"files":335,"bass":{"files":116,"short":0.0907,"long":0.4395,"off":0.3388,"arp":0.0844,"step":0.1739,"leap":0.2939,"bend":0.0004,"leg":0.0034,"slide":0.0064,"chord":0.0223,"phrase":0.0475,"pm":0.0004},"piano":{"files":34,"short":0.1583,"long":0.3088,"off":0.4434,"arp":0.4069,"step":0.1386,"leap":0.1802,"bend":0.0012,"leg":0.0051,"slide":0.0047,"chord":0.3852,"phrase":0.0665,"pm":0.0},"lead":{"files":134,"short":0.1958,"long":0.2036,"off":0.4766,"arp":0.4381,"step":0.2503,"leap":0.3206,"bend":0.0135,"leg":0.0268,"slide":0.0175,"chord":0.0885,"phrase":0.045,"pm":0.0088},"guitar":{"files":259,"short":0.2179,"long":0.2204,"off":0.476,"arp":0.1628,"step":0.0563,"leap":0.1398,"bend":0.0049,"leg":0.016,"slide":0.007,"chord":0.6363,"phrase":0.08,"pm":0.0085},"voice":{"files":47,"short":0.1311,"long":0.3824,"off":0.4398,"arp":0.1071,"step":0.3192,"leap":0.062,"bend":0.0234,"leg":0.0136,"slide":0.0078,"chord":0.0862,"phrase":0.0804,"pm":0.0},"drums":{"files":104,"short":0.3166,"long":0.1877,"off":0.4632,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4609,"phrase":0.0,"pm":0.0},"moves":[0,0.0245,0.1265,0.0585,0.0419,0.2669,0.0017,0.2507,0.0477,0.0669,0.0947,0.0199],"keys":2,"sweep":0.1393},"@collen":{"files":32,"bass":{"files":18,"short":0.1728,"long":0.1248,"off":0.5044,"arp":0.0106,"step":0.0919,"leap":0.1336,"bend":0.0005,"leg":0.0016,"slide":0.0045,"chord":0.0003,"phrase":0.0475,"pm":0.0},"lead":{"files":15,"short":0.1758,"long":0.1518,"off":0.5093,"arp":0.5461,"step":0.1746,"leap":0.3721,"bend":0.024,"leg":0.0069,"slide":0.0202,"chord":0.064,"phrase":0.0377,"pm":0.0429},"guitar":{"files":32,"short":0.2277,"long":0.2067,"off":0.5091,"arp":0.1528,"step":0.0791,"leap":0.1566,"bend":0.0137,"leg":0.0105,"slide":0.013,"chord":0.5082,"phrase":0.0464,"pm":0.1135},"voice":{"files":4,"short":0.0165,"long":0.3766,"off":0.479,"arp":0.0036,"step":0.2176,"leap":0.0444,"bend":0.0008,"leg":0.0313,"slide":0.0154,"chord":0.2456,"phrase":0.0987,"pm":0.0},"drums":{"files":16,"short":0.1841,"long":0.1005,"off":0.4903,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5475,"phrase":0.0,"pm":0.0},"moves":[0,0.0068,0.1869,0.0657,0.035,0.2142,0.0009,0.1647,0.0947,0.0956,0.1195,0.0162],"keys":0,"sweep":0.0769},"@paulgilbert":{"files":30,"bass":{"files":11,"short":0.3261,"long":0.0963,"off":0.5617,"arp":0.1941,"step":0.2116,"leap":0.1397,"bend":0.0014,"leg":0.0061,"slide":0.0156,"chord":0.0017,"phrase":0.0274,"pm":0.0},"lead":{"files":20,"short":0.745,"long":0.027,"off":0.7071,"arp":0.4978,"step":0.4848,"leap":0.1818,"bend":0.0114,"leg":0.1933,"slide":0.0057,"chord":0.0236,"phrase":0.0137,"pm":0.0004},"guitar":{"files":14,"short":0.4291,"long":0.0897,"off":0.5895,"arp":0.1672,"step":0.1075,"leap":0.0938,"bend":0.0101,"leg":0.0831,"slide":0.0148,"chord":0.5936,"phrase":0.0237,"pm":0.0},"drums":{"files":6,"short":0.4489,"long":0.1128,"off":0.5608,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.3377,"phrase":0.0,"pm":0.0},"moves":[0,0.0042,0.1,0.0901,0.0465,0.2704,0.0042,0.2338,0.031,0.0775,0.1268,0.0155],"keys":1,"sweep":0.2105},"@blackmore":{"files":63,"bass":{"files":46,"short":0.1224,"long":0.3393,"off":0.4223,"arp":0.1416,"step":0.2333,"leap":0.2063,"bend":0.0001,"leg":0.002,"slide":0.0056,"chord":0.0008,"phrase":0.0308,"pm":0.0},"piano":{"files":8,"short":0.273,"long":0.2707,"off":0.491,"arp":0.3006,"step":0.1581,"leap":0.0893,"bend":0.01,"leg":0.0,"slide":0.0,"chord":0.5505,"phrase":0.0486,"pm":0.0},"lead":{"files":42,"short":0.3371,"long":0.16,"off":0.5407,"arp":0.4448,"step":0.3451,"leap":0.2437,"bend":0.0213,"leg":0.0722,"slide":0.0225,"chord":0.0801,"phrase":0.0351,"pm":0.0146},"guitar":{"files":47,"short":0.2522,"long":0.2292,"off":0.4832,"arp":0.221,"step":0.1581,"leap":0.1316,"bend":0.0056,"leg":0.0319,"slide":0.01,"chord":0.5177,"phrase":0.0586,"pm":0.0097},"voice":{"files":26,"short":0.1765,"long":0.4283,"off":0.4109,"arp":0.027,"step":0.3755,"leap":0.0505,"bend":0.0028,"leg":0.0033,"slide":0.0016,"chord":0.2525,"phrase":0.0672,"pm":0.0},"drums":{"files":47,"short":0.3981,"long":0.1045,"off":0.5412,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4789,"phrase":0.0,"pm":0.0},"moves":[0,0.0166,0.1488,0.0719,0.0307,0.2366,0.0025,0.2106,0.0621,0.0654,0.1167,0.0379],"keys":6,"sweep":0.1483},"@knopfler":{"files":47,"bass":{"files":32,"short":0.1659,"long":0.4546,"off":0.3498,"arp":0.1138,"step":0.2078,"leap":0.2587,"bend":0.0023,"leg":0.0089,"slide":0.0042,"chord":0.0138,"phrase":0.0152,"pm":0.0},"piano":{"files":14,"short":0.144,"long":0.4041,"off":0.3869,"arp":0.2694,"step":0.1009,"leap":0.1263,"bend":0.0,"leg":0.0018,"slide":0.0,"chord":0.5799,"phrase":0.0722,"pm":0.0},"lead":{"files":27,"short":0.3472,"long":0.1894,"off":0.5329,"arp":0.3641,"step":0.2408,"leap":0.2176,"bend":0.0372,"leg":0.0551,"slide":0.0476,"chord":0.1501,"phrase":0.065,"pm":0.0003},"guitar":{"files":39,"short":0.2742,"long":0.2093,"off":0.4858,"arp":0.1312,"step":0.0622,"leap":0.0872,"bend":0.007,"leg":0.0315,"slide":0.012,"chord":0.7028,"phrase":0.0591,"pm":0.0},"voice":{"files":32,"short":0.3019,"long":0.1787,"off":0.5381,"arp":0.16,"step":0.2539,"leap":0.0702,"bend":0.0042,"leg":0.0228,"slide":0.003,"chord":0.0716,"phrase":0.1003,"pm":0.0},"drums":{"files":30,"short":0.4401,"long":0.087,"off":0.5118,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4351,"phrase":0.0,"pm":0.0},"moves":[0,0.0156,0.1952,0.0579,0.0426,0.2108,0.009,0.1753,0.0868,0.0738,0.1211,0.012],"keys":3,"sweep":0.0814},"@moore":{"files":34,"bass":{"files":15,"short":0.1418,"long":0.4125,"off":0.406,"arp":0.1358,"step":0.1813,"leap":0.2618,"bend":0.0004,"leg":0.0056,"slide":0.0025,"chord":0.0022,"phrase":0.0287,"pm":0.0},"lead":{"files":29,"short":0.4109,"long":0.1566,"off":0.6167,"arp":0.4611,"step":0.3552,"leap":0.1902,"bend":0.0434,"leg":0.0329,"slide":0.0149,"chord":0.0479,"phrase":0.0443,"pm":0.0234},"guitar":{"files":20,"short":0.2878,"long":0.1941,"off":0.4943,"arp":0.1778,"step":0.0854,"leap":0.0992,"bend":0.0118,"leg":0.0107,"slide":0.0091,"chord":0.5973,"phrase":0.0407,"pm":0.0169},"voice":{"files":7,"short":0.2229,"long":0.2875,"off":0.4885,"arp":0.0393,"step":0.2584,"leap":0.0364,"bend":0.0496,"leg":0.0158,"slide":0.0055,"chord":0.3003,"phrase":0.0843,"pm":0.0},"drums":{"files":16,"short":0.1917,"long":0.1694,"off":0.4575,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4492,"phrase":0.0,"pm":0.0},"moves":[0,0.0159,0.1947,0.0938,0.0442,0.1991,0.0035,0.1398,0.0779,0.0832,0.1265,0.0212],"keys":0,"sweep":0.1509},"Musical_Comedy":{"files":17,"bass":{"files":6,"short":0.1602,"long":0.2677,"off":0.3768,"arp":0.2143,"step":0.2081,"leap":0.2523,"bend":0.0,"leg":0.0049,"slide":0.0225,"chord":0.0,"phrase":0.0124,"pm":0.0},"lead":{"files":5,"short":0.125,"long":0.1659,"off":0.5121,"arp":0.4172,"step":0.3679,"leap":0.2719,"bend":0.0091,"leg":0.0764,"slide":0.0022,"chord":0.0043,"phrase":0.0091,"pm":0.0},"guitar":{"files":13,"short":0.2491,"long":0.171,"off":0.5247,"arp":0.0564,"step":0.0487,"leap":0.065,"bend":0.0074,"leg":0.0075,"slide":0.0064,"chord":0.6997,"phrase":0.0949,"pm":0.0022},"drums":{"files":6,"short":0.3238,"long":0.0477,"off":0.5552,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.3927,"phrase":0.0,"pm":0.0},"moves":[0,0.0293,0.0978,0.0465,0.0562,0.2421,0.0,0.2274,0.0513,0.0562,0.1565,0.0367],"keys":0,"sweep":0.0667},"Extreme":{"files":394,"bass":{"files":274,"short":0.3631,"long":0.1524,"off":0.5431,"arp":0.0522,"step":0.174,"leap":0.1218,"bend":0.0034,"leg":0.004,"slide":0.0053,"chord":0.0154,"phrase":0.0151,"pm":0.0028},"piano":{"files":29,"short":0.187,"long":0.3089,"off":0.437,"arp":0.6015,"step":0.2367,"leap":0.2192,"bend":0.0011,"leg":0.0,"slide":0.0,"chord":0.2445,"phrase":0.0523,"pm":0.0014},"lead":{"files":209,"short":0.4722,"long":0.1245,"off":0.5993,"arp":0.2303,"step":0.2167,"leap":0.2053,"bend":0.01,"leg":0.0243,"slide":0.0093,"chord":0.089,"phrase":0.0206,"pm":0.0344},"guitar":{"files":304,"short":0.4322,"long":0.1563,"off":0.5659,"arp":0.0715,"step":0.0812,"leap":0.0696,"bend":0.0039,"leg":0.0123,"slide":0.0109,"chord":0.5631,"phrase":0.0378,"pm":0.0488},"voice":{"files":36,"short":0.1155,"long":0.6557,"off":0.2503,"arp":0.0511,"step":0.1519,"leap":0.059,"bend":0.0025,"leg":0.0008,"slide":0.0017,"chord":0.5696,"phrase":0.0437,"pm":0.0},"drums":{"files":308,"short":0.6057,"long":0.0869,"off":0.6313,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5026,"phrase":0.0,"pm":0.0},"moves":[0,0.0709,0.1146,0.0861,0.0858,0.125,0.027,0.1268,0.1054,0.0829,0.0871,0.0884],"keys":2,"sweep":0.2433},"@harrison":{"files":32,"bass":{"files":27,"short":0.0803,"long":0.4455,"off":0.3443,"arp":0.0599,"step":0.1663,"leap":0.2367,"bend":0.0,"leg":0.0043,"slide":0.0084,"chord":0.0199,"phrase":0.079,"pm":0.0},"piano":{"files":8,"short":0.2242,"long":0.3341,"off":0.4593,"arp":0.2319,"step":0.1073,"leap":0.1217,"bend":0.0,"leg":0.0008,"slide":0.0,"chord":0.5917,"phrase":0.0651,"pm":0.0},"lead":{"files":15,"short":0.184,"long":0.2926,"off":0.4475,"arp":0.3238,"step":0.2751,"leap":0.212,"bend":0.0312,"leg":0.0441,"slide":0.0183,"chord":0.0774,"phrase":0.0604,"pm":0.0},"guitar":{"files":31,"short":0.1351,"long":0.2244,"off":0.4581,"arp":0.0999,"step":0.0496,"leap":0.0724,"bend":0.0126,"leg":0.0157,"slide":0.0064,"chord":0.7466,"phrase":0.0285,"pm":0.0},"voice":{"files":17,"short":0.1288,"long":0.3504,"off":0.4331,"arp":0.1338,"step":0.2908,"leap":0.0678,"bend":0.0,"leg":0.0035,"slide":0.0034,"chord":0.2672,"phrase":0.0865,"pm":0.0},"drums":{"files":27,"short":0.1976,"long":0.2004,"off":0.4449,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5549,"phrase":0.0,"pm":0.0},"moves":[0,0.018,0.13,0.0636,0.0388,0.2938,0.0011,0.2257,0.0366,0.0692,0.108,0.0152],"keys":1,"sweep":0.0657},"Traditionnal":{"files":141,"bass":{"files":29,"short":0.1448,"long":0.5954,"off":0.2571,"arp":0.0393,"step":0.1521,"leap":0.2862,"bend":0.0015,"leg":0.0006,"slide":0.0,"chord":0.084,"phrase":0.0394,"pm":0.0},"piano":{"files":21,"short":0.1201,"long":0.5308,"off":0.2982,"arp":0.4022,"step":0.2377,"leap":0.1368,"bend":0.0,"leg":0.0008,"slide":0.0,"chord":0.2937,"phrase":0.0938,"pm":0.0},"lead":{"files":67,"short":0.1541,"long":0.3188,"off":0.4085,"arp":0.3394,"step":0.3784,"leap":0.198,"bend":0.0035,"leg":0.0173,"slide":0.005,"chord":0.0293,"phrase":0.0369,"pm":0.0012},"guitar":{"files":100,"short":0.1362,"long":0.3371,"off":0.4052,"arp":0.1164,"step":0.0846,"leap":0.1118,"bend":0.0014,"leg":0.0145,"slide":0.0008,"chord":0.6364,"phrase":0.0799,"pm":0.0024},"voice":{"files":14,"short":0.1098,"long":0.4646,"off":0.3519,"arp":0.1039,"step":0.333,"leap":0.0754,"bend":0.0071,"leg":0.0,"slide":0.0013,"chord":0.2678,"phrase":0.0525,"pm":0.0},"drums":{"files":25,"short":0.2854,"long":0.1689,"off":0.4539,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4538,"phrase":0.0,"pm":0.0},"moves":[0,0.0125,0.1335,0.0309,0.0277,0.3192,0.0,0.2568,0.049,0.0633,0.0896,0.0176],"keys":5,"sweep":0.0375},"Exercises":{"files":100,"bass":{"files":31,"short":0.3903,"long":0.1997,"off":0.533,"arp":0.229,"step":0.221,"leap":0.2505,"bend":0.0031,"leg":0.0266,"slide":0.0141,"chord":0.0223,"phrase":0.0303,"pm":0.0},"lead":{"files":62,"short":0.4742,"long":0.0889,"off":0.6288,"arp":0.4801,"step":0.4011,"leap":0.176,"bend":0.0113,"leg":0.1205,"slide":0.0213,"chord":0.0471,"phrase":0.0237,"pm":0.0025},"guitar":{"files":33,"short":0.2364,"long":0.2364,"off":0.4468,"arp":0.0879,"step":0.0928,"leap":0.0405,"bend":0.0057,"leg":0.0166,"slide":0.0135,"chord":0.5987,"phrase":0.075,"pm":0.0},"drums":{"files":36,"short":0.4722,"long":0.1227,"off":0.5705,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4882,"phrase":0.0,"pm":0.0},"moves":[0,0.024,0.1256,0.0776,0.0365,0.2215,0.0034,0.2329,0.0514,0.0856,0.1324,0.0091],"keys":1,"sweep":0.1605},"@hendrix":{"files":32,"bass":{"files":22,"short":0.3898,"long":0.1108,"off":0.5731,"arp":0.2602,"step":0.2928,"leap":0.2,"bend":0.028,"leg":0.0355,"slide":0.0171,"chord":0.0694,"phrase":0.023,"pm":0.0},"lead":{"files":16,"short":0.5302,"long":0.0868,"off":0.6532,"arp":0.3987,"step":0.3359,"leap":0.1345,"bend":0.0899,"leg":0.1097,"slide":0.0402,"chord":0.1331,"phrase":0.049,"pm":0.0015},"guitar":{"files":27,"short":0.4271,"long":0.1314,"off":0.5712,"arp":0.2032,"step":0.1651,"leap":0.1125,"bend":0.0516,"leg":0.0725,"slide":0.0341,"chord":0.4842,"phrase":0.0605,"pm":0.0013},"voice":{"files":8,"short":0.5172,"long":0.0574,"off":0.6729,"arp":0.2909,"step":0.3117,"leap":0.117,"bend":0.0163,"leg":0.0778,"slide":0.029,"chord":0.0399,"phrase":0.0884,"pm":0.0},"drums":{"files":19,"short":0.3487,"long":0.0265,"off":0.5962,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5451,"phrase":0.0,"pm":0.0},"moves":[0,0.0059,0.1362,0.1274,0.022,0.1903,0.0029,0.246,0.0278,0.0805,0.1171,0.0439],"keys":1,"sweep":0.2134},"Blues":{"files":227,"bass":{"files":88,"short":0.2083,"long":0.2038,"off":0.4964,"arp":0.1782,"step":0.2366,"leap":0.1596,"bend":0.0023,"leg":0.0062,"slide":0.0075,"chord":0.0196,"phrase":0.026,"pm":0.0099},"piano":{"files":7,"short":0.4306,"long":0.2523,"off":0.5451,"arp":0.2085,"step":0.1265,"leap":0.0335,"bend":0.0,"leg":0.0,"slide":0.0038,"chord":0.6816,"phrase":0.0548,"pm":0.0},"lead":{"files":102,"short":0.3528,"long":0.1673,"off":0.5599,"arp":0.3961,"step":0.2914,"leap":0.1676,"bend":0.0738,"leg":0.0541,"slide":0.031,"chord":0.1113,"phrase":0.0577,"pm":0.0015},"guitar":{"files":173,"short":0.2067,"long":0.1805,"off":0.5045,"arp":0.2531,"step":0.117,"leap":0.1537,"bend":0.0263,"leg":0.0286,"slide":0.0225,"chord":0.5225,"phrase":0.0645,"pm":0.0108},"voice":{"files":30,"short":0.2586,"long":0.1965,"off":0.5699,"arp":0.1029,"step":0.2499,"leap":0.0479,"bend":0.0092,"leg":0.006,"slide":0.0234,"chord":0.2762,"phrase":0.0813,"pm":0.0079},"drums":{"files":80,"short":0.375,"long":0.1436,"off":0.5073,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5442,"phrase":0.0,"pm":0.0},"moves":[0,0.0093,0.1085,0.083,0.0457,0.271,0.0019,0.2579,0.0476,0.0643,0.094,0.0169],"keys":1,"sweep":0.1789,"walk":749,"bassBars":8914,"approach":1163,"chordBars":16440,"syncChords":11973,"ii":107,"blues12":91},"@srv":{"files":49,"bass":{"files":22,"short":0.1472,"long":0.2081,"off":0.4552,"arp":0.2417,"step":0.1972,"leap":0.1881,"bend":0.0065,"leg":0.0171,"slide":0.0085,"chord":0.0322,"phrase":0.0109,"pm":0.0},"lead":{"files":16,"short":0.4278,"long":0.1247,"off":0.6245,"arp":0.4997,"step":0.3001,"leap":0.1512,"bend":0.1088,"leg":0.075,"slide":0.0322,"chord":0.0992,"phrase":0.0505,"pm":0.0},"guitar":{"files":37,"short":0.2646,"long":0.1003,"off":0.5889,"arp":0.2735,"step":0.1853,"leap":0.0932,"bend":0.0598,"leg":0.0664,"slide":0.0324,"chord":0.4612,"phrase":0.0621,"pm":0.0001},"drums":{"files":18,"short":0.144,"long":0.2315,"off":0.4429,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4151,"phrase":0.0,"pm":0.0},"moves":[0,0.0234,0.0944,0.0822,0.0173,0.265,0.0051,0.3096,0.0264,0.0579,0.0924,0.0264],"keys":1,"sweep":0.051,"walk":217,"bassBars":1977,"approach":264,"chordBars":3415,"syncChords":2913,"ii":5,"blues12":26},"@sambora":{"files":32,"bass":{"files":23,"short":0.2311,"long":0.1572,"off":0.5129,"arp":0.0947,"step":0.1837,"leap":0.1227,"bend":0.0023,"leg":0.0031,"slide":0.0053,"chord":0.0086,"phrase":0.0175,"pm":0.0},"piano":{"files":6,"short":0.1851,"long":0.4187,"off":0.4261,"arp":0.011,"step":0.0175,"leap":0.0097,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.9047,"phrase":0.0168,"pm":0.0},"lead":{"files":11,"short":0.5754,"long":0.1919,"off":0.5931,"arp":0.2762,"step":0.2093,"leap":0.1268,"bend":0.0468,"leg":0.0266,"slide":0.0174,"chord":0.225,"phrase":0.0408,"pm":0.0056},"guitar":{"files":29,"short":0.2467,"long":0.2202,"off":0.503,"arp":0.1349,"step":0.0941,"leap":0.0963,"bend":0.0192,"leg":0.01,"slide":0.0102,"chord":0.5616,"phrase":0.0347,"pm":0.0576},"voice":{"files":9,"short":0.2991,"long":0.2288,"off":0.557,"arp":0.0643,"step":0.2581,"leap":0.0427,"bend":0.007,"leg":0.0,"slide":0.0059,"chord":0.1749,"phrase":0.0549,"pm":0.0},"drums":{"files":21,"short":0.3918,"long":0.2007,"off":0.4604,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5892,"phrase":0.0,"pm":0.0},"moves":[0,0.0043,0.2082,0.0499,0.0427,0.2075,0.0,0.188,0.0962,0.0738,0.1273,0.0022],"keys":0,"sweep":0.0368},"Reggae":{"files":49,"bass":{"files":28,"short":0.2975,"long":0.2428,"off":0.4662,"arp":0.1391,"step":0.2744,"leap":0.2144,"bend":0.0,"leg":0.0,"slide":0.0043,"chord":0.0007,"phrase":0.04,"pm":0.0},"piano":{"files":12,"short":0.2596,"long":0.1172,"off":0.7618,"arp":0.1383,"step":0.0672,"leap":0.0525,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.7635,"phrase":0.0132,"pm":0.0},"lead":{"files":24,"short":0.5995,"long":0.0752,"off":0.6532,"arp":0.2198,"step":0.3844,"leap":0.1113,"bend":0.0187,"leg":0.0281,"slide":0.0158,"chord":0.0253,"phrase":0.0612,"pm":0.0},"guitar":{"files":44,"short":0.2923,"long":0.1154,"off":0.6454,"arp":0.0575,"step":0.0301,"leap":0.0706,"bend":0.0032,"leg":0.0057,"slide":0.0049,"chord":0.7963,"phrase":0.051,"pm":0.0117},"voice":{"files":12,"short":0.3129,"long":0.1642,"off":0.6203,"arp":0.084,"step":0.3071,"leap":0.0578,"bend":0.0168,"leg":0.0121,"slide":0.0085,"chord":0.1237,"phrase":0.0604,"pm":0.0},"drums":{"files":27,"short":0.4598,"long":0.063,"off":0.5946,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.3942,"phrase":0.0,"pm":0.0},"moves":[0,0.0221,0.1298,0.0174,0.0622,0.2763,0.0114,0.2803,0.0957,0.0321,0.0595,0.0134],"keys":1,"sweep":0.0488},"Bossa_Salsa":{"files":80,"bass":{"files":10,"short":0.1793,"long":0.3968,"off":0.407,"arp":0.0931,"step":0.1832,"leap":0.354,"bend":0.0,"leg":0.0309,"slide":0.0009,"chord":0.0,"phrase":0.0322,"pm":0.0},"lead":{"files":20,"short":0.309,"long":0.1634,"off":0.5702,"arp":0.4699,"step":0.3413,"leap":0.2874,"bend":0.0,"leg":0.0039,"slide":0.0042,"chord":0.0682,"phrase":0.0238,"pm":0.0},"guitar":{"files":74,"short":0.2292,"long":0.1993,"off":0.4968,"arp":0.1897,"step":0.1238,"leap":0.1454,"bend":0.0,"leg":0.0098,"slide":0.0031,"chord":0.5069,"phrase":0.105,"pm":0.004},"voice":{"files":6,"short":0.1612,"long":0.2778,"off":0.4769,"arp":0.2653,"step":0.3912,"leap":0.1268,"bend":0.0,"leg":0.0,"slide":0.0032,"chord":0.0039,"phrase":0.0667,"pm":0.0},"drums":{"files":13,"short":0.5452,"long":0.1212,"off":0.5545,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.2534,"phrase":0.0,"pm":0.0},"moves":[0,0.0188,0.1229,0.0727,0.0401,0.3448,0.0088,0.1436,0.0577,0.0665,0.0746,0.0495],"keys":2,"sweep":0.0},"@lukather":{"files":22,"bass":{"files":14,"short":0.2589,"long":0.3881,"off":0.423,"arp":0.0792,"step":0.2727,"leap":0.1834,"bend":0.0,"leg":0.0087,"slide":0.0127,"chord":0.0024,"phrase":0.0844,"pm":0.0171},"piano":{"files":15,"short":0.307,"long":0.1984,"off":0.5311,"arp":0.2365,"step":0.1323,"leap":0.096,"bend":0.0,"leg":0.0,"slide":0.0002,"chord":0.5785,"phrase":0.0665,"pm":0.0},"lead":{"files":11,"short":0.6911,"long":0.0811,"off":0.6778,"arp":0.3937,"step":0.3686,"leap":0.1235,"bend":0.0592,"leg":0.0247,"slide":0.0163,"chord":0.0583,"phrase":0.0353,"pm":0.0009},"guitar":{"files":18,"short":0.3109,"long":0.2432,"off":0.5053,"arp":0.1502,"step":0.0935,"leap":0.08,"bend":0.0145,"leg":0.0204,"slide":0.0256,"chord":0.6244,"phrase":0.0519,"pm":0.0051},"voice":{"files":14,"short":0.3884,"long":0.1436,"off":0.5781,"arp":0.1518,"step":0.3333,"leap":0.0431,"bend":0.0,"leg":0.0439,"slide":0.0017,"chord":0.1429,"phrase":0.0664,"pm":0.0},"drums":{"files":16,"short":0.453,"long":0.0976,"off":0.5844,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4368,"phrase":0.0,"pm":0.0},"moves":[0,0.0147,0.2038,0.0777,0.0546,0.1775,0.0,0.1807,0.0483,0.0536,0.1649,0.0242],"keys":1,"sweep":0.0625},"@pacodelucia":{"files":19,"lead":{"files":7,"short":0.5905,"long":0.0539,"off":0.6414,"arp":0.5107,"step":0.3802,"leap":0.2229,"bend":0.0,"leg":0.0337,"slide":0.0007,"chord":0.1376,"phrase":0.0263,"pm":0.0},"guitar":{"files":13,"short":0.4905,"long":0.1086,"off":0.6325,"arp":0.2713,"step":0.2419,"leap":0.1171,"bend":0.0,"leg":0.0528,"slide":0.0017,"chord":0.4431,"phrase":0.0471,"pm":0.0},"drums":{"files":7,"short":0.2048,"long":0.3747,"off":0.3532,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.0827,"phrase":0.0,"pm":0.0},"moves":[0,0.0611,0.073,0.0637,0.0345,0.251,0.0027,0.1341,0.0744,0.0584,0.1142,0.1328],"keys":2,"sweep":0.0},"@gibbons":{"files":31,"bass":{"files":15,"short":0.1989,"long":0.1378,"off":0.5153,"arp":0.0984,"step":0.114,"leap":0.1123,"bend":0.0,"leg":0.0002,"slide":0.0002,"chord":0.0,"phrase":0.0124,"pm":0.0},"lead":{"files":24,"short":0.3252,"long":0.1577,"off":0.5576,"arp":0.3061,"step":0.2508,"leap":0.1725,"bend":0.0699,"leg":0.0239,"slide":0.0383,"chord":0.1436,"phrase":0.0538,"pm":0.0049},"guitar":{"files":27,"short":0.1512,"long":0.2406,"off":0.5172,"arp":0.0888,"step":0.0758,"leap":0.0712,"bend":0.0132,"leg":0.0199,"slide":0.0189,"chord":0.6746,"phrase":0.0801,"pm":0.0374},"voice":{"files":12,"short":0.2336,"long":0.1878,"off":0.5485,"arp":0.2574,"step":0.3041,"leap":0.0765,"bend":0.0648,"leg":0.0028,"slide":0.0033,"chord":0.0401,"phrase":0.0883,"pm":0.0},"drums":{"files":19,"short":0.2513,"long":0.0498,"off":0.5406,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4442,"phrase":0.0,"pm":0.0},"moves":[0,0.0226,0.1011,0.0543,0.0271,0.1961,0.0,0.2896,0.0543,0.089,0.1523,0.0136],"keys":1,"sweep":0.1574},"@malmsteen":{"files":32,"bass":{"files":23,"short":0.25,"long":0.2247,"off":0.5141,"arp":0.1547,"step":0.2686,"leap":0.157,"bend":0.0,"leg":0.0044,"slide":0.0095,"chord":0.0058,"phrase":0.0144,"pm":0.0083},"piano":{"files":4,"short":0.0783,"long":0.2565,"off":0.4317,"arp":0.6528,"step":0.3057,"leap":0.1974,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.2023,"phrase":0.0698,"pm":0.0},"lead":{"files":29,"short":0.6068,"long":0.1052,"off":0.6615,"arp":0.484,"step":0.4795,"leap":0.1569,"bend":0.0197,"leg":0.0613,"slide":0.0111,"chord":0.0363,"phrase":0.017,"pm":0.0049},"guitar":{"files":14,"short":0.4203,"long":0.1835,"off":0.5634,"arp":0.1146,"step":0.2088,"leap":0.0633,"bend":0.0033,"leg":0.0193,"slide":0.0113,"chord":0.4481,"phrase":0.0599,"pm":0.0483},"voice":{"files":14,"short":0.0983,"long":0.5791,"off":0.2885,"arp":0.0163,"step":0.2542,"leap":0.0385,"bend":0.0285,"leg":0.0,"slide":0.0033,"chord":0.3925,"phrase":0.0811,"pm":0.0},"drums":{"files":25,"short":0.3261,"long":0.1488,"off":0.5195,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.482,"phrase":0.0,"pm":0.0},"moves":[0,0.031,0.1722,0.0578,0.062,0.2321,0.0043,0.1337,0.0717,0.0513,0.1433,0.0406],"keys":0,"sweep":0.0867},"@angus":{"files":31,"bass":{"files":18,"short":0.0497,"long":0.1955,"off":0.4203,"arp":0.0553,"step":0.0963,"leap":0.1232,"bend":0.0,"leg":0.0023,"slide":0.0028,"chord":0.0014,"phrase":0.0245,"pm":0.0001},"lead":{"files":16,"short":0.4559,"long":0.1797,"off":0.5723,"arp":0.2417,"step":0.1896,"leap":0.1952,"bend":0.0901,"leg":0.1266,"slide":0.0222,"chord":0.1825,"phrase":0.0411,"pm":0.0},"guitar":{"files":27,"short":0.1444,"long":0.2658,"off":0.4785,"arp":0.0609,"step":0.0472,"leap":0.0435,"bend":0.0181,"leg":0.0112,"slide":0.0144,"chord":0.777,"phrase":0.0507,"pm":0.0064},"voice":{"files":4,"short":0.0132,"long":0.3643,"off":0.4235,"arp":0.0142,"step":0.2649,"leap":0.0561,"bend":0.04,"leg":0.0043,"slide":0.0119,"chord":0.1168,"phrase":0.1005,"pm":0.0},"drums":{"files":19,"short":0.0502,"long":0.2729,"off":0.3877,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5496,"phrase":0.0,"pm":0.0},"moves":[0,0.0033,0.1421,0.0639,0.0077,0.3029,0.0,0.3194,0.0419,0.0507,0.0683,0.0],"keys":0,"sweep":0.1452},"@jimmypage":{"files":32,"bass":{"files":23,"short":0.4132,"long":0.1312,"off":0.5686,"arp":0.2765,"step":0.2465,"leap":0.1954,"bend":0.0048,"leg":0.0095,"slide":0.004,"chord":0.012,"phrase":0.0263,"pm":0.0},"lead":{"files":13,"short":0.6067,"long":0.0708,"off":0.6655,"arp":0.3691,"step":0.293,"leap":0.1596,"bend":0.0891,"leg":0.0528,"slide":0.0099,"chord":0.1358,"phrase":0.0329,"pm":0.0022},"guitar":{"files":26,"short":0.3654,"long":0.0958,"off":0.5893,"arp":0.1988,"step":0.1441,"leap":0.149,"bend":0.0208,"leg":0.0367,"slide":0.0077,"chord":0.4734,"phrase":0.0491,"pm":0.0022},"voice":{"files":9,"short":0.2476,"long":0.1505,"off":0.5791,"arp":0.0511,"step":0.3037,"leap":0.0473,"bend":0.0093,"leg":0.025,"slide":0.0026,"chord":0.1465,"phrase":0.0936,"pm":0.0},"drums":{"files":21,"short":0.4114,"long":0.0416,"off":0.5746,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4108,"phrase":0.0,"pm":0.0},"moves":[0,0.0112,0.153,0.0731,0.0427,0.2351,0.0,0.2396,0.0405,0.0787,0.1192,0.0067],"keys":1,"sweep":0.1944},"@petrucci":{"files":54,"bass":{"files":36,"short":0.3819,"long":0.1377,"off":0.569,"arp":0.1501,"step":0.2434,"leap":0.1915,"bend":0.0004,"leg":0.0117,"slide":0.0037,"chord":0.0106,"phrase":0.0103,"pm":0.0},"piano":{"files":9,"short":0.4309,"long":0.2761,"off":0.5391,"arp":0.5209,"step":0.2058,"leap":0.1973,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.3856,"phrase":0.0237,"pm":0.0},"lead":{"files":43,"short":0.5471,"long":0.083,"off":0.6342,"arp":0.4278,"step":0.3896,"leap":0.2478,"bend":0.0101,"leg":0.0497,"slide":0.01,"chord":0.0751,"phrase":0.0201,"pm":0.0108},"guitar":{"files":27,"short":0.3194,"long":0.2025,"off":0.5262,"arp":0.1537,"step":0.1874,"leap":0.1395,"bend":0.004,"leg":0.0161,"slide":0.0116,"chord":0.4632,"phrase":0.0455,"pm":0.0534},"drums":{"files":33,"short":0.4655,"long":0.059,"off":0.5987,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4372,"phrase":0.0,"pm":0.0},"moves":[0,0.0331,0.1123,0.0845,0.0634,0.1603,0.0215,0.1752,0.1002,0.0791,0.1239,0.0464],"keys":3,"sweep":0.1701},"@beck":{"files":32,"bass":{"files":13,"short":0.1919,"long":0.3484,"off":0.4789,"arp":0.1979,"step":0.2032,"leap":0.2861,"bend":0.0025,"leg":0.0001,"slide":0.0096,"chord":0.0016,"phrase":0.0114,"pm":0.0},"piano":{"files":9,"short":0.1335,"long":0.2773,"off":0.4535,"arp":0.4711,"step":0.1954,"leap":0.121,"bend":0.0015,"leg":0.0022,"slide":0.0035,"chord":0.3093,"phrase":0.0503,"pm":0.0},"lead":{"files":25,"short":0.2089,"long":0.2813,"off":0.4662,"arp":0.2998,"step":0.2773,"leap":0.2321,"bend":0.0438,"leg":0.0347,"slide":0.0555,"chord":0.069,"phrase":0.0531,"pm":0.0047},"guitar":{"files":22,"short":0.2518,"long":0.3325,"off":0.4511,"arp":0.0805,"step":0.0527,"leap":0.0849,"bend":0.0088,"leg":0.0069,"slide":0.0561,"chord":0.6883,"phrase":0.0674,"pm":0.0002},"voice":{"files":11,"short":0.1532,"long":0.2525,"off":0.4769,"arp":0.2002,"step":0.3113,"leap":0.0797,"bend":0.0171,"leg":0.0,"slide":0.0132,"chord":0.0887,"phrase":0.0802,"pm":0.0},"drums":{"files":12,"short":0.3617,"long":0.017,"off":0.5875,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5056,"phrase":0.0,"pm":0.0},"moves":[0,0.0362,0.1339,0.0471,0.0579,0.2081,0.0217,0.2063,0.0534,0.0443,0.1593,0.0317],"keys":1,"sweep":0.0916},"@schon":{"files":17,"bass":{"files":13,"short":0.0566,"long":0.3785,"off":0.4183,"arp":0.0453,"step":0.198,"leap":0.1714,"bend":0.006,"leg":0.0001,"slide":0.0066,"chord":0.0001,"phrase":0.038,"pm":0.0},"piano":{"files":10,"short":0.1964,"long":0.2092,"off":0.4886,"arp":0.1449,"step":0.0708,"leap":0.0732,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5989,"phrase":0.0622,"pm":0.0},"lead":{"files":12,"short":0.2297,"long":0.2403,"off":0.5203,"arp":0.3088,"step":0.3002,"leap":0.1731,"bend":0.0681,"leg":0.0256,"slide":0.0197,"chord":0.0789,"phrase":0.0418,"pm":0.0},"guitar":{"files":14,"short":0.2029,"long":0.2422,"off":0.4881,"arp":0.1778,"step":0.1256,"leap":0.1183,"bend":0.024,"leg":0.0273,"slide":0.0119,"chord":0.5645,"phrase":0.056,"pm":0.0085},"voice":{"files":12,"short":0.1137,"long":0.3464,"off":0.4639,"arp":0.0357,"step":0.3367,"leap":0.0474,"bend":0.0401,"leg":0.0258,"slide":0.0031,"chord":0.0917,"phrase":0.0874,"pm":0.0},"drums":{"files":15,"short":0.1154,"long":0.0416,"off":0.5106,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5377,"phrase":0.0,"pm":0.0},"moves":[0,0.0719,0.1299,0.0758,0.0354,0.1014,0.0,0.3051,0.062,0.1122,0.0886,0.0177],"keys":1,"sweep":0.3429},"@gilmour":{"files":32,"bass":{"files":24,"short":0.1567,"long":0.4324,"off":0.3666,"arp":0.1672,"step":0.2338,"leap":0.2779,"bend":0.0019,"leg":0.0179,"slide":0.0094,"chord":0.0033,"phrase":0.0382,"pm":0.0},"piano":{"files":8,"short":0.2642,"long":0.4432,"off":0.3873,"arp":0.2339,"step":0.1425,"leap":0.0698,"bend":0.003,"leg":0.0073,"slide":0.0044,"chord":0.5499,"phrase":0.066,"pm":0.0},"lead":{"files":23,"short":0.3003,"long":0.2481,"off":0.5029,"arp":0.2679,"step":0.2098,"leap":0.2022,"bend":0.0569,"leg":0.0261,"slide":0.0652,"chord":0.1231,"phrase":0.037,"pm":0.0019},"guitar":{"files":22,"short":0.2391,"long":0.3454,"off":0.4158,"arp":0.0808,"step":0.0752,"leap":0.0614,"bend":0.0184,"leg":0.0084,"slide":0.0191,"chord":0.7138,"phrase":0.0381,"pm":0.0},"voice":{"files":11,"short":0.1061,"long":0.4176,"off":0.4155,"arp":0.1193,"step":0.2711,"leap":0.0794,"bend":0.0003,"leg":0.0114,"slide":0.008,"chord":0.1201,"phrase":0.091,"pm":0.0},"drums":{"files":16,"short":0.3223,"long":0.29,"off":0.4529,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.3675,"phrase":0.0,"pm":0.0},"moves":[0,0.0147,0.1049,0.0703,0.0661,0.2172,0.0042,0.2172,0.0651,0.064,0.1385,0.0378],"keys":1,"sweep":0.2277},"Soul_Funk":{"files":31,"bass":{"files":27,"short":0.3006,"long":0.1468,"off":0.516,"arp":0.2004,"step":0.2438,"leap":0.261,"bend":0.0002,"leg":0.0142,"slide":0.0066,"chord":0.0005,"phrase":0.0704,"pm":0.0},"piano":{"files":12,"short":0.2118,"long":0.2637,"off":0.4869,"arp":0.1549,"step":0.0699,"leap":0.0253,"bend":0.0,"leg":0.0004,"slide":0.0,"chord":0.7116,"phrase":0.0558,"pm":0.0},"lead":{"files":18,"short":0.3508,"long":0.106,"off":0.6002,"arp":0.3276,"step":0.2791,"leap":0.1602,"bend":0.0149,"leg":0.0253,"slide":0.0119,"chord":0.0604,"phrase":0.0661,"pm":0.0},"guitar":{"files":19,"short":0.3518,"long":0.0788,"off":0.5115,"arp":0.069,"step":0.0149,"leap":0.0695,"bend":0.0,"leg":0.0012,"slide":0.0094,"chord":0.8328,"phrase":0.0266,"pm":0.016},"voice":{"files":14,"short":0.1211,"long":0.2746,"off":0.4524,"arp":0.0891,"step":0.3536,"leap":0.0626,"bend":0.0406,"leg":0.0326,"slide":0.0036,"chord":0.0917,"phrase":0.1077,"pm":0.0},"drums":{"files":26,"short":0.2846,"long":0.0526,"off":0.5112,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4809,"phrase":0.0,"pm":0.0},"moves":[0,0.0278,0.1272,0.0905,0.0616,0.2127,0.0,0.1421,0.0676,0.0895,0.1312,0.0497],"keys":2,"sweep":0.134},"@morello":{"files":32,"bass":{"files":29,"short":0.4502,"long":0.1238,"off":0.5722,"arp":0.076,"step":0.2642,"leap":0.2405,"bend":0.0186,"leg":0.012,"slide":0.0209,"chord":0.0107,"phrase":0.048,"pm":0.0},"lead":{"files":17,"short":0.5618,"long":0.1889,"off":0.5832,"arp":0.1454,"step":0.2684,"leap":0.2216,"bend":0.0298,"leg":0.05,"slide":0.0606,"chord":0.0528,"phrase":0.0351,"pm":0.0},"guitar":{"files":25,"short":0.4426,"long":0.1192,"off":0.5628,"arp":0.059,"step":0.1277,"leap":0.1177,"bend":0.0143,"leg":0.0141,"slide":0.0089,"chord":0.5361,"phrase":0.051,"pm":0.0},"drums":{"files":25,"short":0.4691,"long":0.0419,"off":0.5828,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5286,"phrase":0.0,"pm":0.0},"moves":[0,0.0,0.1441,0.072,0.0466,0.1949,0.0,0.2373,0.0636,0.0636,0.1653,0.0127],"keys":1,"sweep":0.0526},"@summers":{"files":28,"bass":{"files":27,"short":0.1068,"long":0.1668,"off":0.4806,"arp":0.065,"step":0.1193,"leap":0.1997,"bend":0.0,"leg":0.001,"slide":0.0042,"chord":0.0017,"phrase":0.0274,"pm":0.0094},"lead":{"files":12,"short":0.3469,"long":0.0841,"off":0.5915,"arp":0.4391,"step":0.2332,"leap":0.2578,"bend":0.0428,"leg":0.0062,"slide":0.0229,"chord":0.1238,"phrase":0.0352,"pm":0.0072},"guitar":{"files":24,"short":0.1917,"long":0.1997,"off":0.4746,"arp":0.1105,"step":0.0212,"leap":0.0685,"bend":0.0004,"leg":0.0306,"slide":0.0075,"chord":0.7989,"phrase":0.037,"pm":0.014},"voice":{"files":20,"short":0.1486,"long":0.3193,"off":0.4902,"arp":0.081,"step":0.2691,"leap":0.0836,"bend":0.0017,"leg":0.0093,"slide":0.0025,"chord":0.0433,"phrase":0.0985,"pm":0.0},"drums":{"files":23,"short":0.1253,"long":0.1023,"off":0.4738,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4912,"phrase":0.0,"pm":0.0},"moves":[0,0.0144,0.2109,0.0927,0.022,0.138,0.0069,0.2109,0.092,0.1078,0.0893,0.0151],"keys":2,"sweep":0.0397},"@vai":{"files":32,"bass":{"files":15,"short":0.2217,"long":0.2273,"off":0.4433,"arp":0.0677,"step":0.2058,"leap":0.2443,"bend":0.0027,"leg":0.0066,"slide":0.0117,"chord":0.0057,"phrase":0.1132,"pm":0.0},"piano":{"files":6,"short":0.1012,"long":0.1597,"off":0.4654,"arp":0.3471,"step":0.1687,"leap":0.1932,"bend":0.0,"leg":0.0124,"slide":0.005,"chord":0.4908,"phrase":0.0358,"pm":0.0},"lead":{"files":28,"short":0.4906,"long":0.1891,"off":0.5783,"arp":0.3332,"step":0.3558,"leap":0.2053,"bend":0.046,"leg":0.1376,"slide":0.0542,"chord":0.0606,"phrase":0.0355,"pm":0.0325},"guitar":{"files":23,"short":0.1891,"long":0.243,"off":0.4673,"arp":0.1358,"step":0.1247,"leap":0.0938,"bend":0.0088,"leg":0.0241,"slide":0.0377,"chord":0.5743,"phrase":0.0667,"pm":0.0837},"voice":{"files":8,"short":0.1661,"long":0.4525,"off":0.3458,"arp":0.0498,"step":0.1658,"leap":0.0684,"bend":0.0023,"leg":0.0105,"slide":0.0215,"chord":0.4322,"phrase":0.0411,"pm":0.0},"drums":{"files":11,"short":0.1464,"long":0.0597,"off":0.5245,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4247,"phrase":0.0,"pm":0.0},"moves":[0,0.0268,0.1315,0.0752,0.0403,0.1946,0.0027,0.247,0.0698,0.0779,0.1101,0.0242],"keys":12,"sweep":0.1463},"Banjo":{"files":29,"bass":{"files":23,"short":0.1192,"long":0.7289,"off":0.1935,"arp":0.0785,"step":0.219,"leap":0.4317,"bend":0.0008,"leg":0.0002,"slide":0.0047,"chord":0.0052,"phrase":0.1045,"pm":0.0},"lead":{"files":4,"short":0.4949,"long":0.0522,"off":0.6235,"arp":0.4591,"step":0.3763,"leap":0.2414,"bend":0.0287,"leg":0.0484,"slide":0.0606,"chord":0.1036,"phrase":0.0238,"pm":0.0},"guitar":{"files":22,"short":0.1592,"long":0.6848,"off":0.2326,"arp":0.0673,"step":0.0609,"leap":0.0307,"bend":0.0053,"leg":0.0014,"slide":0.003,"chord":0.7867,"phrase":0.0696,"pm":0.0012},"drums":{"files":7,"short":0.5391,"long":0.28,"off":0.5206,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.3383,"phrase":0.0,"pm":0.0},"moves":[0,0.031,0.0786,0.0238,0.0405,0.3595,0.0048,0.2262,0.0571,0.0881,0.0714,0.019],"keys":0,"sweep":0.1765},"@nuno":{"files":33,"bass":{"files":17,"short":0.5699,"long":0.0882,"off":0.6179,"arp":0.2126,"step":0.23,"leap":0.2171,"bend":0.0015,"leg":0.0344,"slide":0.0106,"chord":0.016,"phrase":0.0159,"pm":0.0},"lead":{"files":21,"short":0.7187,"long":0.0629,"off":0.7013,"arp":0.4427,"step":0.3398,"leap":0.2066,"bend":0.0535,"leg":0.1177,"slide":0.0345,"chord":0.0866,"phrase":0.022,"pm":0.0},"guitar":{"files":28,"short":0.5916,"long":0.058,"off":0.6427,"arp":0.2042,"step":0.1415,"leap":0.124,"bend":0.0133,"leg":0.0455,"slide":0.0234,"chord":0.4688,"phrase":0.0505,"pm":0.0048},"drums":{"files":16,"short":0.4566,"long":0.1272,"off":0.5377,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.3592,"phrase":0.0,"pm":0.0},"moves":[0,0.0081,0.1049,0.1242,0.0356,0.28,0.002,0.2342,0.0265,0.0927,0.0784,0.0132],"keys":0,"sweep":0.0775},"@santana":{"files":32,"bass":{"files":16,"short":0.106,"long":0.3388,"off":0.4619,"arp":0.3248,"step":0.1738,"leap":0.2384,"bend":0.0,"leg":0.015,"slide":0.0095,"chord":0.0007,"phrase":0.051,"pm":0.0},"piano":{"files":18,"short":0.1599,"long":0.3554,"off":0.4502,"arp":0.2375,"step":0.0852,"leap":0.0803,"bend":0.0,"leg":0.0011,"slide":0.0001,"chord":0.6919,"phrase":0.0478,"pm":0.0},"lead":{"files":30,"short":0.4566,"long":0.108,"off":0.6219,"arp":0.2979,"step":0.3562,"leap":0.1077,"bend":0.0708,"leg":0.064,"slide":0.0238,"chord":0.0936,"phrase":0.0423,"pm":0.0015},"guitar":{"files":19,"short":0.3151,"long":0.1523,"off":0.5449,"arp":0.1043,"step":0.091,"leap":0.0462,"bend":0.0311,"leg":0.0237,"slide":0.0065,"chord":0.6956,"phrase":0.0245,"pm":0.0027},"voice":{"files":4,"short":0.2447,"long":0.146,"off":0.5472,"arp":0.2067,"step":0.2357,"leap":0.0548,"bend":0.0369,"leg":0.0024,"slide":0.0014,"chord":0.1846,"phrase":0.0941,"pm":0.0},"drums":{"files":18,"short":0.3535,"long":0.0376,"off":0.5505,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5676,"phrase":0.0,"pm":0.0},"moves":[0,0.0239,0.1417,0.0583,0.0294,0.2761,0.0,0.2472,0.0276,0.0546,0.1184,0.0227],"keys":1,"sweep":0.0678},"@felder":{"files":28,"bass":{"files":17,"short":0.1844,"long":0.2838,"off":0.4522,"arp":0.1427,"step":0.1642,"leap":0.2611,"bend":0.0,"leg":0.0013,"slide":0.0162,"chord":0.006,"phrase":0.0842,"pm":0.0},"piano":{"files":7,"short":0.0339,"long":0.6778,"off":0.2173,"arp":0.0738,"step":0.0629,"leap":0.0346,"bend":0.0,"leg":0.0009,"slide":0.0029,"chord":0.7563,"phrase":0.0761,"pm":0.0},"lead":{"files":22,"short":0.239,"long":0.2375,"off":0.4758,"arp":0.358,"step":0.2139,"leap":0.2598,"bend":0.0304,"leg":0.0347,"slide":0.0562,"chord":0.1649,"phrase":0.0614,"pm":0.0},"guitar":{"files":25,"short":0.2336,"long":0.1929,"off":0.4913,"arp":0.1188,"step":0.0307,"leap":0.069,"bend":0.0041,"leg":0.0078,"slide":0.0075,"chord":0.8281,"phrase":0.0199,"pm":0.0},"voice":{"files":11,"short":0.2208,"long":0.2113,"off":0.5094,"arp":0.0951,"step":0.2595,"leap":0.0566,"bend":0.0367,"leg":0.0118,"slide":0.0029,"chord":0.2354,"phrase":0.0677,"pm":0.0},"drums":{"files":20,"short":0.2509,"long":0.1407,"off":0.4825,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.474,"phrase":0.0,"pm":0.0},"moves":[0,0.0281,0.1736,0.0666,0.0286,0.2443,0.0006,0.2127,0.0368,0.0584,0.1198,0.0304],"keys":0,"sweep":0.2609},"@wes":{"files":15,"bass":{"files":5,"short":0.0,"long":0.7966,"off":0.1077,"arp":0.2307,"step":0.2891,"leap":0.4579,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.0,"phrase":0.0065,"pm":0.0},"lead":{"files":5,"short":0.03,"long":0.1057,"off":0.5027,"arp":0.5214,"step":0.4686,"leap":0.0985,"bend":0.0,"leg":0.0353,"slide":0.0245,"chord":0.0234,"phrase":0.0528,"pm":0.0},"guitar":{"files":13,"short":0.0585,"long":0.461,"off":0.3237,"arp":0.1524,"step":0.1748,"leap":0.0459,"bend":0.0002,"leg":0.018,"slide":0.0343,"chord":0.5553,"phrase":0.0936,"pm":0.0},"drums":{"files":7,"short":0.0562,"long":0.271,"off":0.353,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4407,"phrase":0.0,"pm":0.0},"moves":[0,0.0251,0.1307,0.0854,0.0452,0.2362,0.0603,0.1307,0.0503,0.0704,0.1156,0.0503],"keys":0,"sweep":0.0,"walk":206,"bassBars":405,"approach":107,"chordBars":1074,"syncChords":469,"ii":4,"blues12":0},"@bbking":{"files":17,"lead":{"files":13,"short":0.2891,"long":0.1404,"off":0.5589,"arp":0.4717,"step":0.3209,"leap":0.1139,"bend":0.0934,"leg":0.0388,"slide":0.0299,"chord":0.0636,"phrase":0.0859,"pm":0.0098},"guitar":{"files":10,"short":0.1194,"long":0.3488,"off":0.4836,"arp":0.195,"step":0.1445,"leap":0.0506,"bend":0.0061,"leg":0.0167,"slide":0.0046,"chord":0.6181,"phrase":0.0362,"pm":0.0},"moves":[0,0.0048,0.029,0.0386,0.029,0.2512,0.0097,0.3623,0.0725,0.0435,0.1159,0.0435],"keys":0,"sweep":0.0,"walk":0,"bassBars":287,"approach":13,"chordBars":661,"syncChords":390,"ii":0,"blues12":6},"@lizzy":{"files":17,"bass":{"files":10,"short":0.0104,"long":0.1239,"off":0.4774,"arp":0.0493,"step":0.1447,"leap":0.1538,"bend":0.0,"leg":0.0,"slide":0.0012,"chord":0.0006,"phrase":0.0334,"pm":0.0},"lead":{"files":13,"short":0.1852,"long":0.1869,"off":0.52,"arp":0.3056,"step":0.3047,"leap":0.1468,"bend":0.0314,"leg":0.0878,"slide":0.01,"chord":0.141,"phrase":0.0232,"pm":0.009},"guitar":{"files":16,"short":0.079,"long":0.1685,"off":0.4833,"arp":0.0858,"step":0.1016,"leap":0.088,"bend":0.01,"leg":0.0221,"slide":0.0074,"chord":0.5737,"phrase":0.0509,"pm":0.0315},"drums":{"files":7,"short":0.2513,"long":0.0235,"off":0.5856,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5906,"phrase":0.0,"pm":0.0},"moves":[0,0.0186,0.0993,0.0969,0.0678,0.1872,0.0,0.2938,0.0743,0.0621,0.0872,0.0129],"keys":0,"sweep":0.2714},"@scholz":{"files":6,"bass":{"files":5,"short":0.1229,"long":0.2104,"off":0.4716,"arp":0.0947,"step":0.2479,"leap":0.1727,"bend":0.0,"leg":0.0064,"slide":0.0152,"chord":0.0008,"phrase":0.0098,"pm":0.0},"lead":{"files":4,"short":0.3614,"long":0.2378,"off":0.568,"arp":0.2074,"step":0.3849,"leap":0.086,"bend":0.1021,"leg":0.1202,"slide":0.0164,"chord":0.2694,"phrase":0.0262,"pm":0.0},"guitar":{"files":6,"short":0.1707,"long":0.1887,"off":0.4988,"arp":0.1903,"step":0.0657,"leap":0.1875,"bend":0.0109,"leg":0.0165,"slide":0.0101,"chord":0.6697,"phrase":0.0245,"pm":0.0013},"drums":{"files":5,"short":0.2305,"long":0.047,"off":0.5481,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.5164,"phrase":0.0,"pm":0.0},"moves":[0,0.0097,0.1259,0.0799,0.0436,0.2324,0.0,0.2446,0.0436,0.0751,0.1453,0.0],"keys":0,"sweep":0.4308},"@django":{"files":47,"bass":{"files":30,"short":0.1764,"long":0.2976,"off":0.4283,"arp":0.3756,"step":0.3517,"leap":0.2198,"bend":0.0061,"leg":0.043,"slide":0.019,"chord":0.0699,"phrase":0.0385,"pm":0.0},"lead":{"files":40,"short":0.2451,"long":0.1831,"off":0.5139,"arp":0.459,"step":0.4135,"leap":0.1263,"bend":0.0068,"leg":0.0449,"slide":0.0191,"chord":0.0702,"phrase":0.0488,"pm":0.0},"guitar":{"files":46,"short":0.0568,"long":0.4832,"off":0.113,"arp":0.0391,"step":0.0311,"leap":0.0243,"bend":0.0003,"leg":0.0018,"slide":0.001,"chord":0.6437,"phrase":0.2725,"pm":0.0},"drums":{"files":5,"short":0.597,"long":0.0643,"off":0.3916,"arp":0.0,"step":0.0,"leap":0.0,"bend":0.0,"leg":0.0,"slide":0.0,"chord":0.4943,"phrase":0.0,"pm":0.0},"moves":[0,0.0227,0.0959,0.0432,0.0505,0.3265,0.0088,0.1962,0.049,0.082,0.0996,0.0256],"keys":1,"sweep":0.0,"walk":254,"bassBars":2497,"approach":442,"chordBars":4219,"syncChords":708,"ii":23,"blues12":5}};
 const A=D.phrasePalette={};
 A.get=(o,group)=>data[o.genre]||data[group]||data.Pop_Rock;
 A.hero=o=>data['@'+o.melody?.hero]?.lead;
 const books={
 Jazz:[
 ['intro','major','Open cadence','iii7 VI7 ii7 V7'],
 ['intro','minor','Minor approach','iv7 bVII7 iiø V7'],
 ['verse solo','major','Backdoor resolution','Imaj7 iii7 iv7 bVII7 Imaj7 VI7 ii7 V7'],
 ['verse solo','major','Secondary cadence','ii7 V7 Imaj7 IVmaj7 iii7 VI7 ii7 V7'],
 ['verse solo','minor','Relative major','im7 iv7 bVII7 bIIImaj7 bVImaj7 iiø V7 im7'],
 ['bridge','major','Chain of dominants','VI7 II7 V7 I7 IVmaj7 iv7 iii7-VI7 ii7-V7'],
 ['bridge','minor','Chromatic return','iv7 bVII7 bIIImaj7 bVImaj7 iv7 iiø V7 V7'],
 ['solo','major','Two cadences','iii7 VI7 ii7 V7 Imaj7 bIII7 ii7 bII7']
 ],
 Blues:[
 ['intro','major','Climbing pickup','I7 IV7 #ivo7 V7'],
 ['intro','minor','Minor pickup','iv7 i7 iiø V7'],
 ['verse solo','major','Gospel turnaround','I7 IV7 I7 I7 IV7 #ivo7 I7 VI7 II7 V7 I7 V7'],
 ['verse solo','major','Shuffle response','I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7-IV7 I7-V7'],
 ['verse solo','major','West coast','I7 IV7 I7 v7-I7 IV7 iv7 iii7 VI7 ii7 V7 I7-VI7 ii7-V7'],
 ['verse solo','minor','Minor turnaround','i7 iv7 i7 i7 iv7 iv7 i7 i7 iiø V7 i7 bVI7-V7'],
 ['verse solo','minor','Minor response','i7 i7 i7 I7 iv7 iv7 i7 i7 bVI7 V7 i7-iv7 i7-V7']
 ]};
 // Rank compatible four-bar paths by smoothed root-motion likelihood, within a fixed tonal vocabulary.
 A.extend=(list,name,group,part,mode,style)=>{
   if(style.classical||style.band||!name||style.profile?.christmas)return list;
   const add=(n,c)=>{if(!list.some(p=>p.c===c))list.push({n,c,m:mode,use:part})};
   if(books[name]){
     for(const [use,m,n,c] of books[name])if(m===mode&&use.split(' ').includes(part))add(n,c);
     return list;
   }
   if(!['Pop','Rock','Country','Metal','Funk','Reggae'].includes(name)||!['intro','verse','bridge','solo'].includes(part))return list;
   const minor=mode==='minor',rom=minor?['i','bIII','iv','v','bVI','bVII']:['I','ii','iii','IV','V','vi'];
   const offsets=minor?[0,3,5,7,8,10]:[0,2,4,5,7,9];
   const jumps=(data[group]||data.Pop_Rock).moves;
   const paths=[];
   const score=(i,j)=>Math.log(.025+jumps[(12+offsets[j]-offsets[i])%12]);
   for(const a of (part==='bridge'?[1,2,4]:part==='solo'?[0,2]:[0]))for(let b=1;b<6;b++)for(let c=0;c<6;c++)for(const d of (minor?[3,5]:[3,4])){
     const seq=[a,b,c,d];if(new Set(seq).size<4)continue;
     if(group==='Hard_Heavy'&&!minor&&seq.some(i=>i===1||i===2))continue;
     paths.push([score(a,b)+score(b,c)+score(c,d)+score(d,0),seq.map(i=>rom[i]).join(' ')]);
   }
   const n=list.length;
   for(const [,path] of paths.sort((a,b)=>b[0]-a[0])){
     add('Variation · '+path,path);if(list.length>=n+2)break;
   }
   return list;
 };
})(window.SDAW);

// Full-song arrangements. Preserve note identities of untouched clips and the source style library.
(function(D){
 'use strict';
 const F=D.arrangeFlow={};
 const options={
  entrance:['Opening',{one:'Single instrument',kit:'Drums & pickup',voice:'Unaccompanied lead',trio:'Three-part vocal hook',layer:'Build in layers',band:'Instrumental band'}],
  passage:['Bridge',{thin:'Quiet breakdown',pulse:'Bass & drums',answer:'Instrumental answer',lift:'Build to chorus'}],
  closeStyle:['Finale',{hit:'Stop together',sing:'Last words alone',solo:'Guitar spotlight',soloFade:'Long guitar solo + fade',refrainFade:'Solo + chorus twice + fade',refrainHit:'Solo + chorus twice + hit',music:'Instrumental ending',fade:'Fade out'}],
  changes:['Drums & bass',{space:'Sparse',busy:'More fills',cascade:'Snare → toms → ride bell',double:'Double snare accents'}]
 };
 F.controls=(opts,row,render)=>{
   const el=D.el,box=el('details',{class:'form-directions',open:opts.showForm?true:null,ontoggle:e=>{if(e.target.isConnected)opts.showForm=e.target.open;}},[
    el('summary',{style:{fontWeight:'bold',cursor:'pointer',padding:'9px 0',color:'#aeccff'}},'Arrangement · openings, bridges & finales')
   ]);
    if(opts.genre==='Blues'){
      box.appendChild(D.bluesPhrasing.control(opts,row,render));
      const mode=D.bluesPhrasing.balance(opts);
      if(mode==='twelve')box.appendChild(el('p',{class:'st-note blues-dialogue-help'},
        '12-bar verse · Voice 1–2, 5–6, 9–11 · Guitar 3–4, 7–8, 12. Auto harmony uses the quick change to IV in bar 2. Your chord choices take priority.'));
    }
   for(const [k,[label,values]] of Object.entries(options)){
    box.appendChild(row(label,el('select',{'aria-label':label,onchange:e=>{opts[k]=e.target.value;opts.showForm=true;render();}},
     Object.entries({auto:'Auto · follow the idea',original:'Original style',...(opts.genre==='Blues'&&k==='entrance'?D.bluesSong.openings:{}),...(D.balladSolo.isBallad(opts)&&k==='entrance'?D.balladSolo.openings:{}),...(D.balladSolo.isBallad(opts)&&k==='closeStyle'?{reply:'Instrumental reply after the last line'}:{}),...values,...(k==='entrance'?D.backingVocals.openings(opts):{})}).map(([id,name])=>el('option',{value:id,selected:(opts[k]||'auto')===id?true:null},name)))));
   }
   if(D.balladSolo.isBallad(opts)&&D.balladDynamics.is(opts.entrance))
     box.appendChild(el('p',{class:'st-note'},'The band builds gradually. The strings bring the opening theme back near the climax. Each part can be edited in the score.'));
   box.appendChild(el('p',{class:'st-note'},'Long solos need a lead guitar. Repeated choruses also need a singer and a chorus in the form. Vocal openings use the selected singer. Three parts need two backing voices. Missing parts use the closest available arrangement. Choosing a bridge adds one if needed. Part Director and manual lead choices take priority.'));
   return box;
 };
 F.form=(secs,o)=>{
   const custom=k=>o[k]&&o[k]!=='auto'&&o[k]!=='original';
   if(custom('entrance')&&secs[0]?.type!=='intro')secs=[{type:'intro',name:'Intro',length:4},...secs];
   if(custom('passage')&&!secs.some(s=>s.type==='bridge')){
     const at=secs.findLastIndex(s=>s.type==='chorus');
     const i=at>0?at:Math.max(1,secs.length-(secs.at(-1)?.type==='outro'?1:0));
     secs=[...secs.slice(0,i),{name:'Bridge',type:'bridge',length:4},...secs.slice(i)];
   }
   if(custom('closeStyle')&&secs.at(-1)?.type!=='outro')secs=[...secs,{type:'outro',name:'Outro',length:4}];
   // Keep the guitarist in the original solo engine. Lyrics are fitted to complete chorus cycles later.
   const st=D.songgen.styleOf(o),plan=D.songgen.vocalPlan(o);
   const solo=st.tracks.find(t=>t.role==='melody'&&o.tracks?.[t.id]?.on&&/guitar|strat|les paul/i.test(o.tracks[t.id].inst||t.inst));
   const chorus=secs.findLast(s=>s.type==='chorus');
   let mode=o.closeStyle;
   const automatic=!mode||mode==='auto';
   const blocked=directed(o,secs,secs.at(-1));
   if(automatic&&!st.openEnding&&!st.profile?.christmas&&!st.classical&&!st.band&&(!o.ending||o.ending==='auto')&&['Rock','Pop','Funk','Metal','Country'].includes(o.genre)&&!D.songgen.planActive(o.leadPlan)){
     const slot=(Math.imul(o.seed||1,0x9e3779b1)>>>0)%11;
     if(slot<2)mode=slot?'soloFade':'refrainFade';
   }
   if(solo&&!blocked&&['soloFade','refrainFade','refrainHit'].includes(mode)){
     if(!plan||!chorus||chorus.length<4)mode='soloFade';
     const length=mode==='soloFade'?16:chorus.length*2;
     if(secs.at(-1).type==='outro')secs=secs.slice(0,-1);
     secs=[...secs,{name:'Solo · Coda',type:'solo',length,coda:mode}];
   }

   if(o.genre==='Blues')secs=D.bluesSong.form(secs,o);
   let start=0;return secs.map(s=>{const x={...s,start};start+=s.length;return x;});
 };
 const pc=x=>(x%12+12)%12;
 function near(x,pcs,lo,hi){
   for(let d=0;d<=36;d++)for(const pitch of [x+d,x-d])if(pitch>=lo&&pitch<=hi&&pcs.includes(pc(pitch)))return pitch;
   return Math.round((lo+hi)/2);
 }
 function directed(o,sections,sec){
   if(!sec)return false;
   const key=D.maestro.sectionKeyList(sections)[sections.indexOf(sec)];
   return Object.keys(o.director?.parts||{}).some(id=>D.maestro.cellActive(D.maestro.cellFor(o.director,id,{key})));
 }
 F.finale=(o,st,sections,ts,specs)=>{
   if(sections.at(-1)?.coda)return sections.at(-1).coda;
   if(['soloFade','refrainFade','refrainHit'].includes(o.closeStyle))return 'original';
   if(sections.at(-1)?.type!=='outro'||st.classical||directed(o,sections,sections.at(-1))||D.songgen.planActive({outro:o.leadPlan?.outro}))return 'original';
   const role=t=>specs.find(a=>a.id===t.styleTrack)?.role;
   const guitar=ts.some(t=>t.type==='guitar'&&role(t)==='melody'&&t.clips.length);
   const vox=ts.some(t=>role(t)==='vocal');
   if(o.closeStyle==='reply'&&(!vox||!D.balladSolo.isBallad(o)))return 'original';
   if(o.closeStyle&&o.closeStyle!=='auto'){
     if(o.closeStyle==='sing'&&!vox||o.closeStyle==='solo'&&!guitar)return 'music';
     return o.closeStyle;
   }
   if(st.ending==='jazz'||st.openEnding||st.profile?.christmas||o.ending&&o.ending!=='auto')return 'original';
   if(sections.at(-1)?.bluesTag)return guitar&&(Math.imul(o.seed||1,2654435761)>>>0)%3===0?'solo':'music';
   if(vox&&D.balladSolo.isBallad(o)&&!o.ref&&!o.director?.enabled)return D.balladSolo.ending(o,guitar);
   const gentle=/ballad|jazz|bolero|bossa|blues|django|pass|gilmour|funk|reggae|jackson|mars|salsa|cumbia|disco/i.test(o.genre);
   const choices=['music','original','original',...(guitar&&!D.songgen.planActive(o.leadPlan)?['solo','solo']:[]),...(vox?['sing']:[]),...(o.genre==='Blues'?['hit','music']:gentle?['fade','fade']:['hit','hit','fade'])];
   const salt=Math.imul((o.seed||1)^0x174a2e91,0x9e3779b1)>>>0;
   return choices[Math.floor(salt/4294967296*choices.length)];
 };
 F.prepare=(song,o,st,specs,sections,close)=>{
   const B=D.barTicks(song),beat=D.beatTicks(song);
   if(st.classical||!sections.length||B!==16||beat!==4)return;
   const end=sections.at(-1),intro=sections[0],ts=song.tracks;
   const spec=t=>specs.find(a=>a.id===t.styleTrack)||{},role=t=>spec(t).role;
   const vox=ts.find(t=>role(t)==='vocal'),choir=ts.filter(t=>role(t)==='choir'),voices=ts.filter(t=>t===vox||choir.includes(t));
   const band=ts.filter(t=>!voices.includes(t)),dr=band.find(t=>t.styleTrack==='drums')||band.find(t=>t.type==='drums'),bass=band.find(t=>role(t)==='bass');
   const guitar=band.find(t=>t.type==='guitar'&&role(t)==='melody');
   const alive=(t,lo,hi)=>t?.clips.some(c=>c.start<hi&&c.start+c.len>lo);
   const patterns=new Map(song.patterns.map(p=>[p.id,p]));
   // A separate seeded generator leaves the guitarist's decision stream alone.
   let r=Math.imul((o.seed||1)^0x7ca45d12,0x85ebca6b);
   const rng=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296),pick=a=>a[Math.floor(rng()*a.length)];
   const choose=(k,a)=>o[k]&&o[k]!=='auto'?o[k]:pick(a);
   const genre=o.genre||'', latin=/salsa|merengue|bachata|cumbia|bolero|bossa|latin/i.test(genre);
   const heavy=/metal|maiden|ozzy|van halen|extreme|malmsteen|gilbert|ac\/dc/i.test(genre);
   const soft=/ballad|jazz|bolero|bossa|blues|django|pass|gilmour/i.test(genre);
   const groove=/funk|reggae|jackson|mars|salsa|bossa|cumbia|disco/i.test(genre);
   const theme=sections.find(s=>s.type==='chorus')||sections.find(s=>s.type==='verse');
   // A theme can come back at the opening over the opening harmony.
   let entrance=choose('entrance',['one','one','layer','layer','band','original',...(dr&&!soft?['kit']:[]),...(vox?['voice']:[]),...(vox&&choir.length>=2?['trio']:[])]);
   if(D.balladSolo.isBallad(o)&&!o.ref&&!o.director?.enabled)
     entrance=D.balladSolo.entry(o,vox,choir);
   entrance=D.backingVocals.opening(o,entrance,vox?choir.length:0);
   // 0.1.65 · A Lyric Sheet decides the voices: no wordless vocal opening, and a sung Intro is kept.
   if(o.lyricSheet&&D.lyricSheet)entrance=D.lyricSheet.entrance(o,entrance);
   if(song.gen.bluesBand?.opening||intro.type!=='intro'||directed(o,sections,intro)||(!D.backingVocals.isOpening(entrance)&&D.songgen.planActive({intro:o.leadPlan?.intro})))entrance='original';
   if(entrance==='trio'&&choir.length<2)entrance='voice';
   if((entrance==='voice'&&!vox)||(entrance==='kit'&&!dr))entrance='one';
   const record=song.gen.arrangement={entrance,finale:close,bridges:[],fills:[],bass:[]};
   const pcsAt=tick=>{
     const mark=song.chords.findLast(c=>c.tick<=tick+.0001),ch=mark&&D.parseChord(mark.name);
     return ch?.intervals?.length?ch.intervals.map(x=>pc(x+ch.root)):[0,4,7];
   };
   const erase=(track,a,b)=>{if(track)track.clips=track.clips.filter(c=>c.start<a||c.start>=b);};
   function put(t,at,p){
     patterns.set(p.id,p);song.patterns.push(p);
     t.clips.push({id:D.uid('clp'),kind:'pattern',patternId:p.id,start:at,len:p.length});
     t.clips.sort((x,y)=>x.start-y.start);
   }
   // Edit only the destination bar. Other occurrences of linked riffs stay intact.
   function bar(t,at,title){
     const c=t.clips.find(c=>c.start===at),old=patterns.get(c?.patternId);
     if(old&&old.length!==B)return null;
     const p=D.makePattern(t.type==='drums'?'drums':'notes',title,B,t.color);
     if(old?.notes)p.notes=old.notes.map(n=>({...D.deepCopy(n),id:D.uid('n')}));
     if(old?.drum)p.drum=D.deepCopy(old.drum);
     if(c)t.clips.splice(t.clips.indexOf(c),1);
     put(t,at,p);return p;
   }
   function vocal(t,at,len){
     const source=D.store.trackNotes(t),from=theme?.start*B||0;
     const notes=source.filter(n=>n.start>=from&&n.start<from+len);
     const [lo,hi]=spec(t).range||[50,74];let last=Math.round((lo+hi)/2);
     for(let k=0;k<len;k+=B){
       const phrase=notes.filter(n=>n.start>=from+k&&n.start<from+k+B);
       const p=bar(t,at+k,'Vocal hook');if(!p)continue;
       p.notes=(phrase.length?phrase:[0,4,6,10].map((start,i)=>({start:from+k+start,dur:[4,2,4,6][i],pitch:last+[0,2,4,0][i],vel:82}))).map(n=>{
         const start=n.start-from-k;
         last=near(n.pitch,pcsAt(at+k+start),lo,hi);
         return {id:D.uid('n'),start,dur:Math.min(n.dur,B-start),pitch:last,vel:n.vel,tech:{}};
       });
     }
   }
   // Repeat a rhythmic cell, then change its contour or leave a breath.
   function varied(pool,history){
     const last=history.at(-1)?.kind,again=last&&history.at(-2)?.kind===last;
     const others=again?pool.filter(k=>k!==last):pool;
     return pick(others.length?others:pool);
   }
   function drumFill(at,kind){
     const p=bar(dr,at,'Drums · '+kind);if(!p)return;
     const rows=p.drum.rows;
     const hit=(k,i,v)=>{if(rows[k])rows[k][i]=Math.max(rows[k][i]||0,v);};
     const cut=kind==='cascade'||kind==='roll'||kind==='swing'?8:12;
     for(const [id,row] of Object.entries(rows))if(id!=='kick')row.fill(0,cut);
     const play=(start,seq)=>seq.forEach(([id,v],i)=>{if(id)hit(id,start+i,v)});
     if(kind==='cascade'){
       play(8,[['snare',.88],['snare',.56],['tom1',.81],['tom1',.61],['tom2',.85],['tom2',.66],['floor',.93],['bell',.91]]);
       hit('kick',15,.76);
     }
     if(kind==='roll'){
       play(8,heavy?[['snare',.9],['snare',.48],['kick',.82],['snare',.7],['tom1',.77],['tom2',.83],['floor',.92],['crash',.82]]:
        [['snare',.55],['snare',.46],['snare',.7],['snare',.48],['tom1',.74],['tom2',.8],['floor',.9],['bell',.8]]);
     }
     if(kind==='double')play(12,[['snare',.86],['snare',.54],['kick',.78],['bell',.78]]);
     if(kind==='ghost')play(12,[['hhc',.48],['snare',.28],['snare',.77],['hho',.62]]);
     if(kind==='swing'){
       hit('ride',8,.62);hit('snare',10,.37);hit('tom1',12,.55);hit('tom2',14,.67);hit('bell',15,.59);
     }
     if(kind==='shuffle'){
       hit('snare',12,.76);hit('tom2',14,.62);hit('floor',15,.73);hit('ride',12,.48);
     }
     if(kind==='latin')play(12,[['tom1',.64],['tom1',.42],['tom2',.83],['perc',.79]]);
     if(kind==='pickup')play(12,[['snare',.74],['snare',.46],['tom1',.81],['tom2',.9]]);
     if(kind==='brush'){hit('snare',12,.4);hit('ride',14,.51);}

     record.fills.push({bar:at/B+1,kind});
   }
   function line(at,kind){
     if(!bass)return;
     const clip=bass.clips.find(c=>c.start===at),src=patterns.get(clip?.patternId);
     if(!src?.notes.length||src.length!==B||src.notes.some(n=>n.tie||n.start>=12&&n.tech?.slide))return;
     const before=src.notes.filter(n=>n.start<12).sort((a,b)=>a.start-b.start).at(-1);
     const after=patterns.get(bass.clips.find(c=>c.start===at+B)?.patternId)?.notes?.[0];
     const prev=before?.pitch||src.notes[0].pitch,here=pcsAt(at+12),there=pcsAt(at+B);
     const target=after?.start===0?after.pitch:near(prev,[there[0]],29,49);
     const step=target>prev?-1:target<prev?1:pick([-1,1]);
     const approach=near(target+step,[pc(target+step)],28,54);
     const anchor=near(prev,here,28,50),fifth=near(target+step*4,[here[2]??here[0]],28,52);
     const lines={
       stop:[[12,1,anchor]],walk:[[12,2,fifth],[14,1,near(target+2*step,[pc(target+2*step)],28,54)],[15,1,approach]],
       push:[[12,1.5,anchor],[14,2,target]],answer:[[12,2,fifth],[14,1.5,approach]],
       skip:[[12,1.5,anchor],[15,1,near(anchor+12,[pc(anchor)],28,55)]],
       hold:[[12,4,near(prev,[here[0]],28,50)]]
     };
     const p=bar(bass,at,'Bass · '+kind);if(!p)return;
     // The tab on a four-string bass must still represent the sounding pitch.
     if(target<28||target>63)lines.push[1][2]=near(target,[pc(target)],28,55);
     p.notes=p.notes.filter(n=>n.start<12);p.notes.forEach(n=>{n.dur=Math.min(n.dur,12-n.start);});
     lines[kind].forEach(([start,dur,pitch],i)=>{
       const pos=D.autoFretBass(pitch);if(pos)p.notes.push({id:D.uid('n'),start,dur,pitch,vel:D.clamp(Math.round((before?.vel||84)*(i===0?1:.86)),30,116),tech:{},string:pos.string,fret:pos.fret});
     });
     record.bass.push({bar:at/B+1,kind});
   }
   // Form the entrances before adapting lyrics so the sung words receive fresh alignment.
   if(entrance!=='original'){
     const stop=intro.length*B;
     const players=band.filter(t=>t.type!=='drums'&&t!==bass&&alive(t,0,B));
     let first=(D.balladSolo.isBallad(o)&&players.length?pick(players):players.find(t=>t===guitar)||players.find(t=>t.type==='guitar'))||players[0]||band.find(t=>alive(t,0,B));
     if(entrance==='kit'){
       first=dr;
       if(!alive(dr,0,B)){
         const p=bar(dr,0,'Drum count-in');if(p){const x=p.drum.rows;x.kick[0]=.92;x.hhc[0]=.68;x.hhc[4]=.54;x.snare[4]=.66;}
         drumFill(0,soft?'brush':latin?'latin':'roll');
       }else if(o.changes!=='original')drumFill(0,latin?'latin':'pickup');
     }
     if(['trio','voice','leadChoir'].includes(entrance)){
       voices.forEach(t=>erase(t,0,stop));
       vocal(vox,0,stop);band.forEach(t=>erase(t,0,stop));
       if(dr&&entrance!=='leadChoir'&&!D.balladSolo.isBallad(o)&&o.changes!=='original'&&stop>=2*B)drumFill(stop-B,latin?'latin':soft?'brush':'pickup');
      }else if(entrance==='choirOnly'||entrance==='choirBand'){
        voices.forEach(t=>erase(t,0,stop));
        if(entrance==='choirOnly')band.forEach(t=>erase(t,0,stop));
      }else if(first){
       voices.forEach(t=>erase(t,0,stop));
       if(entrance!=='band'){
       const alone=entrance==='one'&&stop>=4*B&&alive(first,B,2*B)?2*B:B;
       band.filter(t=>t!==first).forEach(t=>erase(t,0,alone));
       if(entrance==='layer'&&stop>=3*B&&alive(first,B,2*B))band.filter(t=>t!==first&&t!==bass).forEach(t=>erase(t,B,2*B));
       }
     }
   }
   for(const sec of sections.filter(s=>s.type==='bridge')){
     if(directed(o,sections,sec)||D.songgen.planActive({bridge:o.leadPlan?.bridge})){
       record.bridges.push({bar:sec.start+1,kind:'original'});continue;
     }
     let kind=choose('passage',['original','thin','lift','answer',...(bass&&dr?['pulse']:[])]);
     // Automated salsa bridges keep the full rhythm section under the sonero.
     if(genre==='Salsa'&&(!o.passage||o.passage==='auto'))kind='original';
     if(o.lyricSheet&&D.lyricSheet)kind=D.lyricSheet.bridge(o,sec,kind);   // 0.1.65 · a sung bridge keeps its voices
     const a=sec.start*B,b=a+sec.length*B,m=a+Math.max(1,Math.floor(sec.length/2))*B;
     const beds=band.filter(t=>t.type!=='drums'&&t!==bass&&alive(t,a,m));
     const keep=beds.find(t=>['strum','arp','harmony'].includes(role(t)))||beds[0];
     if(kind==='pulse'&&(!alive(dr,a,m)||!alive(bass,a,m)))kind='thin';
     const pins=kind==='pulse'?[dr,bass]:[keep].filter(Boolean);
     if(['thin','lift','pulse'].includes(kind)&&pins.some(t=>alive(t,a,a+B))){
       if(kind==='pulse'&&Array.from({length:sec.length},(_,i)=>a+i*B).every(at=>band.some(t=>alive(t,at,at+B))))voices.forEach(t=>erase(t,a,b));
       for(let at=a;at<m;at+=B)if(pins.some(t=>alive(t,at,at+B))){
         const retained=kind==='lift'&&at>=a+B?[...pins,bass]:pins;
         ts.filter(t=>!retained.includes(t)&&t!==vox).forEach(t=>erase(t,at,at+B));
       }
     }
     if(kind==='answer'&&beds.length&&Array.from({length:sec.length},(_,i)=>a+i*B).every(at=>band.some(t=>t.type!=='drums'&&t!==bass&&alive(t,at,at+B))))voices.forEach(t=>erase(t,a,b));
     else if(kind==='answer')kind='original';
     record.bridges.push({bar:sec.start+1,kind});
   }
   const out=end.start*B,finish=(end.start+end.length)*B;
   if(end.coda&&guitar){
     const cycle=end.length/2;
     record.coda={bar:end.start+1,length:end.length,cycles:0};
     voices.forEach(t=>erase(t,out,finish));
     // An intro or solo can be sparse in the original style. Fall back to a playable reprise.
     const pool=guitar.clips.filter(c=>c.start<out&&c.len===B&&patterns.get(c.patternId)?.notes?.length);
     for(let i=0;i<end.length;i++){
       const at=out+i*B;
       if(!alive(guitar,at,at+B)&&pool.length){
         const src=pool[i%pool.length],p=bar(guitar,at,'Coda · answer');
         if(p)p.notes=patterns.get(src.patternId).notes.map(n=>{
           const pitch=near(n.pitch,pcsAt(at+n.start),42,82),pos=D.autoFret(pitch);
           return {id:D.uid('n'),pitch,start:n.start,dur:Math.min(n.dur,B-n.start),tech:{},vel:n.vel,...pos};
         });
       }
     }
     if(close!=='soloFade'&&vox){
       const original=sections.findLast(s=>s.type==='chorus'),base=original.start*B;
       const template=song.sections.pop();record.coda.cycles=2;
       for(let repeat=0;repeat<2;repeat++){
         const start=end.start+repeat*cycle;
         song.sections.push({...template,id:D.uid('s'),name:'Chorus · Coda '+(repeat+1),start,length:cycle,
           color:song.sections.find(s=>s.start===original.start)?.color||template.color});
         for(const t of voices){
           const source=t.clips.filter(c=>c.start>=base&&c.start<base+cycle*B);
           if(!source.length&&t===vox)vocal(t,start*B,cycle*B);
           for(const c of source){
             const p=D.deepCopy(patterns.get(c.patternId));if(!p)continue;
             p.id=D.uid('pat');p.notes.forEach(n=>n.id=D.uid('n'));put(t,start*B+c.start-base,p);
           }
         }
       }
       // Leave headroom for words and let answers rise into the holes.
       for(const c of guitar.clips.filter(c=>c.start>=out&&c.len===B)){
         const p=bar(guitar,c.start,'Guitar · under chorus');
         if(p)for(const n of p.notes)n.vel=D.clamp(Math.round(n.vel*(n.start<8 ? .74:.88)),1,121);
       }
     }
   }

   if(close==='sing'){
     voices.forEach(t=>erase(t,out,finish));vocal(vox,out,finish-out);
     band.forEach(t=>erase(t,finish-Math.min(2,end.length)*B,finish));
   }
   // For a ballad fade leave the final section to the band, so the last word is still clear.
   const bandFade=close==='fade'&&D.balladSolo.isBallad(o)&&!o.ref&&!o.director?.enabled;
   if(close==='music'||close==='solo'||bandFade){
     if(band.some(t=>alive(t,out,finish)))voices.forEach(t=>erase(t,out,finish));
     if(close==='solo'){
       const solo=sections.find(s=>s.type==='solo'),pool=guitar.clips.filter(c=>c.start<out&&c.len===B&&patterns.get(c.patternId)?.notes?.length);
       const source=pool.filter(c=>solo&&c.start>=solo.start*B&&c.start<(solo.start+solo.length)*B);
       const motifs=source.length?source:pool;
       for(let i=0;i<end.length;i++){
         const at=out+i*B,model=patterns.get(motifs[i%motifs.length]?.patternId);
         if(!model)continue;
         const p=bar(guitar,at,'Guitar · reprise');if(!p)continue;
         const shift=pc(pcsAt(at)[0]-pcsAt(motifs[i%motifs.length].start)[0]+6)-6;
         p.notes=model.notes.map(n=>{
           const f=n.fret+shift, pitch=n.pitch+shift;
           const pos=Number.isFinite(f)&&f>=0&&f<=22?{fret:f,string:n.string}:D.autoFret(pitch);
           const z={...D.deepCopy(n),id:D.uid('n')};
           if(pos&&CONFIG.guitar.tuning[pos.string]+pos.fret===pitch)Object.assign(z,pos,{pitch});
           return z;
         });
         if(i===end.length-1){
           const n=p.notes.at(-1);
           if(n){
             const pitch=near(n.pitch,pcsAt(at+n.start),43,84),pos=D.autoFret(pitch);
             if(pos)Object.assign(n,{pitch,string:pos.string,fret:pos.fret});
             n.dur=Math.max(.25,B-n.start);n.tech={vib:true};
           }
         }
       }
     }
   }
   if(close==='refrainHit'){
     // Last chord button after two whole vocal cycles, not over the final word.
     song.sections.push({name:'Outro',id:D.uid('s'),length:1,start:song.bars,color:song.sections[0].color});
     song.bars++;
     const root=pc(D.noteIndex(song.key)+(song.gen.modulated||0)),name=D.NOTE_NAMES[root]+(song.scale==='minor'?'m':'');
     song.chords.push({tick:finish,name});
     for(const t of band){
       if(t===dr){const p=bar(dr,finish,'Final accent');p.drum.rows.kick[0]=.93;p.drum.rows.crash[0]=.86;}
       if(t!==bass&&t!==guitar)continue;
       const pitch=near(t===bass?37:64,[root],t===bass?28:44,t===bass?51:79);
       const pos=t===bass?D.autoFretBass(pitch):D.autoFret(pitch);
       const p=bar(t,finish,'Final accent');
       p.notes=[{id:D.uid('n'),start:0,pitch,dur:2,vel:99,tech:{stacc:true},...pos}];
     }
   }
   if(close==='hit'){
     const at=finish-B;
     if(close==='hit')for(const t of voices)erase(t,out,finish);
     for(const t of band){
       if(t===dr){const p=bar(t,at,'Final hit');if(!p)continue;const rows=p.drum.rows;Object.values(rows).forEach(r=>r.fill(0));rows.kick[0]=.94;rows.crash[0]=.78;continue;}
       if(!alive(t,at,finish))continue;
       const p=bar(t,at,'Final hit');if(!p)continue;
       if(p.drum){Object.values(p.drum.rows).forEach(r=>r.fill(0,1));continue;}
       const start=Math.min(...p.notes.map(n=>n.start));
       p.notes=p.notes.filter(n=>n.start===start);p.notes.forEach(n=>{n.start=0;n.dur=1;n.tech={stacc:true};});
     }
   }
   // Colour existing material, leaving the profile's actual melody and its techniques in charge.
   const profile=D.phrasePalette.get(o,D.expression18.family(genre));
   const jazz=genre==='Jazz',blues=genre==='Blues',combo=jazz||blues;
   const piano=band.find(t=>t.styleTrack==='piano'&&role(t)==='harmony'&&t.play!=='pad');
   const pluck=band.find(t=>t.type==='guitar'&&t.play==='arp'&&t!==guitar);
   const hero=D.phrasePalette.hero(o);
   record.colours={comp:0,walking:0,arp:0,lead:0};
   let h=(o.seed||1)^0x543684,random=()=>((h=Math.imul(h,48271)>>>0)/4294967296);
   if(o.changes!=='original')for(const sec of sections){
     if(directed(o,sections,sec)||sec.type==='outro'||sec.coda||sec.type==='intro'&&['voice','trio','leadChoir','choirOnly'].includes(entrance))continue;
     const phrase=sec.type==='solo'||sec.type==='bridge';
     for(let i=0;i<sec.length;i++){
       const at=(sec.start+i)*B,base=t=>patterns.get(t?.clips.find(c=>c.start===at&&c.len===B)?.patternId);
       const safe=p=>p?.length===B&&p.notes?.length&&!p.notes.some(n=>n.tie||Object.values(n.tech||{}).some(Boolean));
       const keyboard=base(piano);
       if(safe(keyboard)&&random()<(combo ? .18+.34*profile.syncChords/profile.chordBars:.11+(profile.piano?.off||0)*.24)){
         const starts=[...new Set(keyboard.notes.map(n=>n.start))].sort((a,b)=>a-b);
         const from=starts.find(x=>x>=4&&x<14&&(x%4===0||x%4===2));
         if(from!=null){
           const to=from+(from%4===0?2:-2);
           if(!starts.includes(to)&&!keyboard.notes.some(n=>n.start<from&&n.start+n.dur>to)&&pcsAt(at+to).join()===pcsAt(at+from).join()){
             const p=bar(piano,at,'Piano · answer');
             const next=starts.find(x=>x>from)??B;
             p.notes.filter(n=>n.start===from).sort((a,b)=>a.pitch-b.pitch).forEach((n,k)=>{
               const spread=!combo&&random()<(profile.piano?.arp||0)&&next-to>=3;
               n.start=to+(spread?Math.min(1,k*.25):0);
               n.dur=Math.min(n.dur,next-n.start,combo?1.8:4);
             });
             p.notes.sort((a,b)=>a.start-b.start);record.colours.comp++;
           }
         }
       }
       const arp=base(pluck);
       if(safe(arp)&&arp.notes.length>=5&&random()<.25+(profile.guitar?.arp||0)*.25){
         const p=bar(pluck,at,'Arpeggio · upper answer');
         for(const n of p.notes)if(n.start%4===2)n.vel=D.clamp(Math.round(n.vel*1.12),1,116);
         record.colours.arp++;
       }
       if(combo&&bass&&['walking','boogie','walk'].includes(bass.play)&&safe(base(bass))&&i%4!==3&&random()<(jazz ? .21:.09)+profile.approach/profile.bassBars){
         const first=base(bass).notes[0],target=baseNext(bass,at);
         if(first&&target&&first.start===0&&target.start===0&&target.pitch>=29&&target.pitch<=54){
           const chord=pcsAt(at),third=near(first.pitch+3,[chord[1]??chord[0]],28,52);
           const next=pcsAt(at+8),direction=target.pitch>=first.pitch?-1:1;
           const pitches=[first.pitch,third,near(target.pitch+direction*4,next,28,53),target.pitch+direction];
           if(pitches.every(x=>D.autoFretBass(x))){
             const p=bar(bass,at,jazz?'Walking · approach':'Boogie · return');
             p.notes=pitches.map((pitch,k)=>({id:D.uid('n'),pitch,start:k*4,dur:k===3?3.5:4,vel:[88,74,81,72][k],tech:{},...D.autoFretBass(pitch)}));
             record.colours.walking++;
           }
         }
       }
       function baseNext(t,x){return patterns.get(t.clips.find(c=>c.start===x+B)?.patternId)?.notes?.[0];}
       const l=base(guitar);
       if((combo||hero)&&l?.notes?.length&&i%2===1&&!o.leadPlan?.[sec.type]?.includes('rest')){
         const last=l.notes.at(-1);
         if(!last.tie&&last.dur>=2&&!Object.values(last.tech||{}).some(Boolean)&&random()<.27+(hero?.long||0)*.6){
           const p=bar(guitar,at,l.name),n=p.notes.at(-1);
           if(blues||hero?.bend>.045)n.dur=Math.min(B-n.start,n.dur+1);
           else if(phrase||jazz)n.dur=Math.max(1,n.dur-.5);
           n.vel=D.clamp(Math.round(n.vel*(phrase?1.06:.96)),1,123);
           record.colours.lead++;
         }
       }
     }
   }

   if(o.changes!=='original'){
     // Attack-density changes measured in the user's GP sample, shrunk toward the pooled rate.
     const [fills,bars]=heavy?[1732,18210]:latin?[24,455]:/reggae/i.test(genre)?[41,886]:
       /funk|soul/i.test(genre)?[80,1687]:/progressive/i.test(genre)?[581,5564]:
       /blues|jazz/i.test(genre)?[96,1511]:/rock|pop/i.test(genre)?[392,6427]:[7978,91064];
     const rate=(fills+44)/(bars+500);
     const odds=o.changes==='space' ? .28:['cascade','double'].includes(o.changes)?1:o.changes==='busy' ? .94:D.clamp(rate*8,.38,soft ? .52:.84);
     let last=-10;
     for(const sec of sections){
       if(directed(o,sections,sec))continue;
       if(sec.type==='intro'&&['trio','voice'].includes(entrance))continue;
       for(let i=3;i<sec.length;i+=4){
         const barIndex=sec.start+i,at=barIndex*B;
         if(at+B>=finish||sec===end&&!end.coda||barIndex-last<4)continue;
         const boundary=i===sec.length-1;
         if(rng()>odds*(boundary?1:.36))continue;
         const choices=jazz?['swing','brush','ghost','swing']:blues?['shuffle','double','ghost','pickup','shuffle']:
           latin?['latin','pickup','latin']:heavy?['cascade','roll','double','roll']:soft?['brush','ghost','double']:
           ['double','pickup','roll','ghost','cascade'];
         if(profile.sweep>.15&&!latin&&!jazz)choices.push('cascade');
         const kind=['cascade','double'].includes(o.changes)&&boundary?o.changes:varied(choices,record.fills);
         if(dr&&alive(dr,at,at+B)&&!record.fills.some(x=>x.bar===barIndex+1))drumFill(at,kind);
         if(bass&&alive(bass,at,at+B)&&alive(bass,at+B,at+2*B))
           line(at,['roll','cascade'].includes(kind)?'hold':varied(jazz?['answer','hold','push']:blues?['answer','skip','hold']:latin?['push','answer']:groove?['skip','push','answer']:soft?['walk','answer','hold']:['answer','push','skip','walk'],record.bass));
         last=barIndex;
       }
     }
   }
   return {record,voices,vox,choir,spec,pcsAt,introBars:intro.length,close,finish};
 };
 F.finish=(song,x)=>{
   if(!x)return;
   const {record,vox,choir,spec,pcsAt,close}=x,B=D.barTicks(song);
   if(record.entrance==='trio'){
     const dur=x.introBars*B;
     const lead=D.store.trackNotes(vox).filter(n=>n.start<dur);
     const used=new Map();
     choir.slice(0,2).forEach((t,i)=>{
       const p=D.makePattern('notes','Three-part opening',dur,t.color);
       const [lo,hi]=spec(t).range||[48,74];let last=i?lo+5:hi-6;
       for(const n of lead){
         const occupied=used.get(n.start)||[pc(n.pitch)];
         const chord=pcsAt(n.start),free=chord.filter(y=>!occupied.includes(y));
         last=near(Math.round((last+n.pitch+(i?-7:5))/2),free.length?free:chord,lo,hi);
         occupied.push(pc(last));used.set(n.start,occupied);
         p.notes.push({id:D.uid('n'),pitch:last,start:n.start,dur:Math.min(n.dur,dur-n.start),tech:{},vel:Math.round((n.vel||85)*.8)});
       }
       if(p.notes.length){song.patterns.push(p);t.clips.unshift({id:D.uid('clp'),kind:'pattern',start:0,len:dur,patternId:p.id});}
     });
   }
   if(['fade','soloFade','refrainFade'].includes(close)){
     const end=song.bars*B,from=Math.max(0,end-(record.coda?Math.ceil(record.coda.length*.75):5)*B);
     for(const t of song.tracks){
       const peak=t.vol??.8;t.auto??={};
       const base=t.auto.vol||[];
       t.auto.vol=base.filter(p=>p.t<from).concat(Array.from({length:17},(_,i)=>{
         const at=from+Math.floor((end-from-1)*i/16);
         return {t:at,v:(base.length?D.autoValue(base,at):peak)*Math.cos(i*Math.PI/32)};
       }));t.auto.vol.at(-1).v=0;
     }
   }
   const used=new Set(song.tracks.flatMap(t=>t.clips.map(c=>c.patternId)));
   song.patterns=song.patterns.filter(p=>used.has(p.id));
 };
})(window.SDAW);

// A playable reduction of the seeded bebop line, not a second backing track.
(function(D){
 'use strict';
 const tuning=CONFIG.guitar.tuning,pc=n=>(n+120)%12;
 const pos=(string,fret)=>({string,fret,pitch:tuning[string]+fret});
 const span=a=>{const fs=a.map(p=>p.fret).filter(Boolean);return fs.length?Math.max(...fs)-Math.min(...fs):0;};
 function grips(ch){
   const tones=ch.intervals,root=ch.root,third=tones.find(i=>[3,4].includes(i))??4;
   const guide=tones.find(i=>[10,11,9].includes(i))??7;
   const targets=new Set(tones.map(pc)),cache=[];
   for(let bs=0;bs<3;bs++)for(let bf=0;bf<=12;bf++){
     const bass=pos(bs,bf);if(pc(bass.pitch)!==(ch.bass??root))continue;
     const options=[];
     for(let s=bs+1;s<6;s++)for(let f=0;f<=15;f++){
       const n=pos(s,f),deg=pc(n.pitch-root);
       if(n.pitch>bass.pitch+2&&targets.has(deg)&&span([bass,n])<=4)options.push({...n,deg});
     }
     for(const high of options.filter(n=>n.string>=3&&n.pitch>=58&&n.pitch<=79)){
       const mid=options.filter(n=>n.string<high.string&&n.pitch<high.pitch-1&&[third,guide].includes(n.deg));
       const add=inner=>{
         const shape=[bass,...inner,high];if(span(shape)>4) return;
         const frets=shape.map(n=>n.fret).filter(Boolean);
         const covered=[third,guide].filter(v=>shape.some(x=>x.deg===v)).length;
         cache.push({shape,bass,high,covered,reach:span(shape),hand:frets.length?Math.min(...frets):1});
       };
       for(const a of mid){
         add([a]);
         for(const b of mid)if(b.string>a.string&&b.pitch>a.pitch+1&&a.deg!==b.deg)add([a,b]);
       }
       add([]);
     }
   }
   return cache;
 }
 D.chordMelody=o=>{
   const recipe=D.deepCopy(o),opts=D.deepCopy(o);
   const style=D.STYLES.Jazz,lead=style.tracks.find(t=>t.id==='lead');
   Object.assign(opts,{jazzFormat:'combo',ref:'',vocals:'instrumental',choir:'none',extras:[],director:null,
    entrance:'original',closeStyle:'original',passage:'original',changes:'original',leadPlan:{},melody:{...lead.mel,hero:'joepass'}});
   for(const [id,t] of Object.entries(opts.tracks))t.on=id==='lead';
   opts.tracks.lead.inst=lead.inst;
   const song=D.songgen.createSong(opts),track=song.tracks.find(t=>t.styleTrack==='lead');
   const raw=new Map(song.patterns.map(p=>[p.id,p])),line=[];
   for(const c of track.clips)for(const n of raw.get(c.patternId)?.notes||[])if(!n.tie)line.push({...n,start:c.start+n.start});
   line.sort((a,b)=>a.start-b.start||b.pitch-a.pitch);
   track.clips=[];song.patterns=[];song.gen.opts=recipe;track.name='Chord Melody · Jazz Guitar';
   song.title='Jazz · Chord Melody';track.pan=0;track.vol=.87;
   let seed=(o.seed||1)^0x61636f72;
   const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const map=new Map(),motifs=new Map();
   let previous={high:{pitch:67},bass:{pitch:45},hand:4};
   const detail=o.jazzTexture||'balanced';
   const stats=song.gen.chordMelody={texture:detail,grips:0,answers:0};
   function shapeAt(t,aim){
     const tag=song.chords.findLast(c=>c.tick<=t)?.name||song.key;
     if(!map.has(tag))map.set(tag,grips(D.parseChord(tag)));
     let best=null,cost=Infinity;
     for(const g of map.get(tag)){
       const weight=Math.abs(g.high.pitch-aim)*1.8+Math.abs(g.hand-previous.hand)*.86+
         Math.abs(g.bass.pitch-previous.bass.pitch)*.26+g.reach*.56+(2-g.covered)*2.6+
         (g.shape.length<3?14:0)+(g.high.pitch===previous.high.pitch?1.7:0)+Math.max(g.hand-9,0)*.6;
       if(weight<cost){cost=weight;best=g;}
     }
     return best;
   }
   let cursor=0;
   for(let bar=0;bar<song.bars;bar++){
     const sec=song.sections.find(s=>bar>=s.start&&bar<s.start+s.length);
     const develop=/solo/i.test(sec?.name),ending=bar===song.bars-1;
     const pattern=D.makePattern('notes','Chord Melody · '+(sec?.name||'Jazz')+' '+(bar+1),16,track.color);
     const note=(n,start,dur,vel,voice)=>pattern.notes.push({id:D.uid('n'),pitch:n.pitch,string:n.string,fret:n.fret,start,dur,vel,voice,tech:{}});
     for(const at of ending?[0]:[0,8]){
       const t=bar*16+at;
       while(cursor<line.length&&line[cursor].start<t)cursor++;
       const src=line.slice(cursor,cursor+8).filter(n=>n.start<t+8);
       const top=src[0]?.pitch??previous.high.pitch+[2,-3,4,-2][Math.floor(rand()*4)];
       let aim=top;while(aim<61)aim+=12;while(aim>77)aim-=12;
       const key=/head/i.test(sec?.name)?(bar-sec.start)+'/'+at:null;
       if(key&&motifs.has(key))aim=motifs.get(key);else if(key)motifs.set(key,aim);
       const g=shapeAt(t,aim);
       if(!g)throw Error('No jazz guitar voicing at bar '+(bar+1));
       previous=g;
       const spacious=detail==='space',walk=detail==='walk';
       const answer=!ending&&rand()<Math.min(.97,(develop ? .8:spacious ? .26:.5)+.33*o.density);
       const delayed=!ending&&at===8&&bar%4!==3&&rand()<(walk ? .2:.36);
       const rhythm=!answer?[]:develop&&!delayed&&rand()<o.complexity*.72?[2,4,6]:walk?[4,6]:rand()<.55?[4]:[4,6];
       const offset=delayed?2:0;
       const duration=ending?16:rhythm[0]||8;
       const full=ending||at===0||rand()<(develop ? .35:spacious ? .42:.78);
       note(g.high,at+offset,duration-offset,ending?83:87+Math.floor(rand()*14),0);
       note(g.bass,at,ending?16:Math.min(4,duration),at===0?78:69,1);
       if(full){for(const n of g.shape.slice(1,-1))note(n,at+offset,duration-offset,62+Math.floor(rand()*8),0);stats.grips++;}
       let prev=g.high;
       for(const [i,start] of rhythm.entries()){
         const chord=D.parseChord(song.chords.findLast(c=>c.tick<=t+start)?.name||song.key);
         const target=src[i+1]?.pitch??(prev.pitch+(i%2?-2:2));
         const candidates=[];
         for(let s=3;s<6;s++)for(let f=0;f<=16;f++){
           const p=pos(s,f);if(p.pitch<57||p.pitch>80||p.pitch===prev.pitch)continue;
           const delta=pc(p.pitch-chord.root);
           const cost=Math.abs(p.pitch-prev.pitch)*.68+Math.abs(f-g.hand-1)*.65+
            Math.min(pc(p.pitch-target),pc(target-p.pitch))*1.6+(chord.intervals.includes(delta)?0:1.4);
           candidates.push({p,cost});
         }
         candidates.sort((a,b)=>a.cost-b.cost);prev=candidates[0].p;
         note(prev,at+start,(rhythm[i+1]??8)-start,79+Math.floor(rand()*14),0);stats.answers++;
         if(start===4&&(walk||rand()<.22)){
           const next=D.parseChord(song.chords.findLast(c=>c.tick<=t+8)?.name||song.key);
           const targets=[];
           for(let s=0;s<3;s++)for(let f=0;f<=12;f++){
             const p=pos(s,f);if(span([prev,p])>4||p.pitch>=prev.pitch-6||p.pitch===g.bass.pitch)continue;
             const d=pc(p.pitch-next.root);
             if(![1,11].includes(d)&&!chord.intervals.includes(pc(p.pitch-chord.root)))continue;
             targets.push({p,cost:Math.abs(g.bass.pitch-p.pitch)+([1,11].includes(d)?0:3)+Math.abs(f-g.hand)*.3});
           }
           targets.sort((a,b)=>a.cost-b.cost);if(targets.length)note(targets[0].p,at+start,(rhythm[i+1]??8)-start,65,1);
         }
       }
     }
     pattern.notes.sort((a,b)=>a.start-b.start||b.pitch-a.pitch);
     song.patterns.push(pattern);track.clips.push({id:D.uid('clp'),kind:'pattern',patternId:pattern.id,start:bar*16,len:16});
   }
   return D.guitarPlay.finish(song);
 };
})(window.SDAW);

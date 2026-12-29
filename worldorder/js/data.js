// World Order: countries, blocs, equipment, buildings, events. Figures are rounded estimates for the start of 2027.
(function (root) {
const START = 2027, WEEKS = 52;
const GOODS = { food: ['Food', '🌾'], energy: ['Energy', '🛢️'], metal: ['Metals', '⛏️'], rare: ['Rare earths', '💎'], chip: ['Chips', '🔲'] };
// name|gdp $B|people M|government|stability|tech|active K|reserve K|tanks|armoured|artillery|jets|jet level|bombers|helicopters|drones|air defence|warships|submarines|carriers|missiles|warheads|self-supply % food energy metal rare chip|camp -100 east .. 100 west
const C = `USA|United States|31800|343|d|66|9.6|1320|800|4650|32000|5200|2650|3.5|140|5000|13000|620|110|67|11|5200|3700|125|112|80|25|55|100
CHN|China|20600|1405|a|74|8.8|2030|510|5600|24000|9400|2100|3.2|220|1500|15000|900|165|60|3|4200|620|92|82|150|460|45|-78
RUS|Russia|2550|143|a|60|7.6|1320|1800|3600|14500|9500|1050|2.9|120|1250|16000|780|75|62|1|2600|4300|135|190|170|60|6|-95
IND|India|4550|1465|d|63|6.8|1470|1150|3900|9200|8200|540|2.4|0|760|2600|260|46|18|2|700|180|106|62|105|35|6|18
JPN|Japan|4500|122|d|80|8.9|247|56|460|1500|620|270|3.3|0|380|500|140|62|23|2|400|0|46|14|62|10|80|86
DEU|Germany|5300|84|d|75|8.7|184|34|310|2700|330|200|2.8|0|250|600|70|15|6|0|320|0|94|34|66|5|42|90
GBR|United Kingdom|4300|69|d|72|8.7|141|70|210|1700|260|165|3.4|0|230|650|45|24|10|2|330|225|66|58|40|4|26|94
FRA|France|3550|68|d|66|8.6|202|42|215|3200|210|235|2.9|0|390|600|60|28|10|1|380|290|118|56|48|5|30|82
ITA|Italy|2700|59|d|68|8.1|161|18|200|2500|330|200|3.1|0|330|300|50|28|8|2|180|0|82|24|58|3|24|82
KOR|South Korea|1950|52|d|73|8.8|450|3100|2200|4200|7800|400|3|0|680|900|260|46|21|0|2600|0|50|18|112|6|190|80
CAN|Canada|2420|41|d|76|7.9|68|27|100|1100|170|75|2.2|0|140|120|10|15|4|0|60|0|180|172|150|60|12|90
AUS|Australia|2000|27.5|d|79|8|59|33|75|1300|110|100|3.3|0|130|180|20|12|6|0|150|0|210|230|420|190|5|90
BRA|Brazil|2350|213|d|60|6.2|375|1340|450|1900|1100|105|2.3|0|190|120|40|15|5|0|60|0|185|108|190|70|5|12
ESP|Spain|1950|49|d|70|8|133|15|320|1600|620|150|2.6|0|140|200|35|13|3|1|120|0|112|28|66|4|10|82
MEX|Mexico|1980|132|d|56|5.8|260|80|0|900|320|5|1.5|0|140|80|0|10|0|0|0|0|92|76|98|10|14|38
TUR|Türkiye|1600|86|h|58|7.4|373|380|2280|9200|2700|215|2.4|0|490|1900|110|34|13|1|600|0|106|32|108|16|4|38
IDN|Indonesia|1500|285|d|64|5.6|405|400|330|1200|1100|60|2|0|160|140|30|32|5|0|60|0|100|142|170|80|4|4
NLD|Netherlands|1330|18|d|77|8.7|42|8|18|600|60|45|4|0|70|120|20|9|3|0|160|0|150|34|62|2|120|90
SAU|Saudi Arabia|1250|35|m|68|7|257|0|900|7600|1500|360|2.6|0|270|700|210|12|0|0|700|0|32|330|60|12|2|26
POL|Poland|1130|38|d|71|7.6|230|210|850|2500|1050|105|2.7|0|210|500|50|6|1|0|350|0|122|52|82|3|6|90
CHE|Switzerland|1080|9.1|d|89|8.6|20|125|220|1200|270|54|2.3|0|44|50|20|0|0|0|0|0|54|46|30|1|24|58
TWN|Taiwan|980|23.4|d|72|9|170|1650|890|2300|1900|290|2.4|0|230|600|150|28|4|0|1700|0|32|8|60|2|1450|82
BEL|Belgium|720|11.8|d|70|8.3|25|6|0|500|60|42|3|0|30|60|6|4|0|0|40|0|84|26|72|2|22|88
SWE|Sweden|690|10.7|d|79|8.6|27|34|110|1000|80|95|2.8|0|55|160|15|9|4|0|80|0|78|74|210|30|14|86
IRL|Ireland|680|5.5|d|81|7.8|8|2|0|130|24|0|1|0|8|10|0|4|0|0|0|0|190|28|30|1|40|62
ISR|Israel|640|10|d|55|9|173|465|1370|6500|650|310|3.6|0|130|2100|90|10|5|0|900|90|44|68|32|4|46|74
ARG|Argentina|720|47|d|52|5.6|74|0|230|900|320|30|2|0|85|60|4|14|0|0|0|0|290|96|80|30|2|42
ARE|United Arab Emirates|580|11|m|80|7.4|65|0|400|2900|270|140|2.8|0|230|600|60|10|0|0|250|0|22|270|120|6|3|32
SGP|Singapore|580|6.1|h|88|8.9|51|252|160|1700|200|105|3.1|0|75|200|35|10|4|0|80|0|8|4|20|1|230|56
NOR|Norway|530|5.6|d|87|8.4|25|40|44|450|90|48|4|0|30|80|12|5|6|0|120|0|58|690|120|20|4|90
AUT|Austria|570|9.2|d|76|8|23|110|58|500|110|15|2.6|0|60|40|6|0|0|0|0|0|92|38|96|4|18|66
THA|Thailand|580|72|h|52|5.9|360|200|400|2600|1100|100|2.2|0|290|120|20|15|1|1|40|0|170|56|66|30|12|22
VNM|Vietnam|520|101|a|72|6|480|5000|1800|3600|3500|75|2.3|0|100|250|110|22|6|0|250|0|130|74|86|160|10|-12
PHL|Philippines|510|117|d|58|5.2|145|130|20|800|360|24|2|0|100|80|10|14|0|0|60|0|78|52|90|20|14|58
BGD|Bangladesh|500|175|h|44|4.4|163|0|320|600|460|44|1.8|0|65|50|12|10|2|0|20|0|94|50|20|4|1|4
MYS|Malaysia|480|35|h|66|6.2|113|52|48|1300|300|40|2.3|0|60|60|10|12|2|0|30|0|62|130|60|40|32|10
DNK|Denmark|480|6|d|84|8.4|17|44|44|350|40|40|4|0|35|60|6|9|0|0|60|0|190|54|30|60|6|92
COL|Colombia|440|53|d|48|5.2|265|35|0|1000|330|20|1.8|0|270|100|2|8|4|0|0|0|92|210|90|10|1|30
ZAF|South Africa|430|64|d|46|5.8|69|15|190|1700|400|20|2.4|0|90|80|10|4|3|0|10|0|112|92|330|60|3|-8
ROU|Romania|430|19|d|62|6.8|72|55|330|1300|800|45|2.4|0|60|120|22|7|0|0|60|0|140|74|60|3|3|86
PAK|Pakistan|410|255|h|38|6.1|660|550|2600|5800|4600|430|2.4|0|350|900|130|11|8|0|600|170|98|62|60|10|1|-22
CZE|Czechia|400|10.8|d|74|7.8|28|4|70|700|160|26|2.4|0|45|60|10|0|0|0|10|0|106|60|74|2|10|84
EGY|Egypt|390|118|a|48|5.8|440|480|3600|9000|4800|430|2.2|0|300|400|220|18|8|2|250|0|52|76|76|6|1|10
CHL|Chile|360|20|d|66|6.2|69|40|240|1300|560|44|2.4|0|60|40|8|8|4|0|40|0|120|36|560|50|1|44
PRT|Portugal|340|10.4|d|76|7.4|24|24|34|600|140|28|2.4|0|30|60|2|5|2|0|10|0|76|26|58|10|8|84
FIN|Finland|320|5.6|d|85|8.3|24|870|200|1500|1500|58|3|0|28|100|30|10|0|0|90|0|84|54|130|30|8|86
PER|Peru|320|34|d|40|5|95|190|160|800|340|44|2|0|80|20|6|9|6|0|10|0|94|86|480|20|0|24
KAZ|Kazakhstan|330|21|a|62|5.6|39|0|300|1500|600|80|2.2|0|60|60|40|0|0|0|60|0|150|230|290|80|1|-24
IRN|Iran|360|91|a|32|6.2|560|350|1500|2200|5600|180|1.7|0|180|3200|130|8|14|0|1400|0|88|170|120|10|1|-82
DZA|Algeria|290|48|a|50|5.4|139|150|1600|4200|1100|180|2.6|0|270|200|110|12|6|0|250|0|46|250|60|10|0|-34
IRQ|Iraq|290|46|h|30|4.4|193|0|400|3400|500|60|2.2|0|170|100|12|0|0|0|20|0|50|330|20|4|0|-14
HUN|Hungary|260|9.5|d|60|7.2|41|20|70|700|80|14|2.6|0|40|40|6|0|0|0|10|0|146|44|42|2|8|42
GRC|Greece|280|10.3|d|64|7.2|132|289|1200|4000|1900|225|2.6|0|270|200|110|20|10|0|250|0|94|32|90|14|3|82
UKR|Ukraine|225|33|d|58|7.6|880|600|900|4300|2300|110|2.4|0|130|9000|90|1|0|0|700|0|210|64|110|30|3|86
QAT|Qatar|250|3|m|84|7|17|0|90|1000|80|95|2.9|0|90|60|40|8|0|0|120|0|10|900|30|2|0|30
NZL|New Zealand|280|5.3|d|86|7.6|9|3|0|180|24|0|1|0|20|10|0|2|0|0|0|0|360|74|40|10|2|82
KWT|Kuwait|170|4.9|m|72|6.4|18|24|300|1200|220|70|2.8|0|70|40|30|0|0|0|10|0|8|780|20|1|0|40
NGA|Nigeria|260|238|h|34|4.6|143|0|300|2200|400|35|1.9|0|60|120|4|10|0|0|0|0|82|230|60|20|0|10
MAR|Morocco|180|38|m|60|5.4|196|150|640|3800|900|70|2.3|0|110|260|30|6|0|0|60|0|82|14|260|30|0|46
ETH|Ethiopia|130|135|h|28|4.2|250|100|300|700|700|34|2.2|0|45|120|12|0|0|0|10|0|84|58|40|10|0|-6
AGO|Angola|120|39|a|44|4|107|0|280|900|500|70|2.2|0|110|10|14|2|0|0|0|0|60|420|80|50|0|-8
KEN|Kenya|140|57|d|50|4.6|24|0|70|600|100|17|1.8|0|70|30|0|2|0|0|0|0|86|40|40|40|0|36
VEN|Venezuela|100|28|a|26|4.6|120|8|350|800|700|40|2.2|0|70|50|30|4|1|0|20|0|60|330|130|20|0|-20
CUB|Cuba|60|9.7|a|34|4.2|49|39|400|800|1100|15|1.8|0|30|10|40|2|0|0|0|0|52|40|120|10|0|-70
PRK|North Korea|30|26|a|62|5.4|1280|600|3800|3400|13500|540|1.4|60|290|900|300|14|70|0|1500|60|76|70|120|100|0|-92
SYR|Syria|25|24|h|22|4|90|0|600|1300|700|20|1.6|0|30|60|10|0|0|0|10|0|58|50|40|4|0|14
LBN|Lebanon|30|5.8|h|24|4.8|60|0|200|1300|300|4|1|0|40|10|0|0|0|0|0|0|40|6|10|1|0|30
JOR|Jordan|58|11.5|m|64|5.4|100|65|700|2100|520|55|2.3|0|90|60|24|0|0|0|30|0|30|14|40|4|0|46
YEM|Yemen|18|41|h|12|3.6|120|0|200|700|500|20|1.4|0|20|300|10|0|0|0|250|0|28|70|10|2|0|-40
AFG|Afghanistan|18|44|a|34|2.8|170|0|50|600|180|4|1|0|40|10|0|0|0|0|0|0|72|30|60|90|0|-26
AZE|Azerbaijan|82|10.3|a|66|6|68|300|500|1200|700|38|2.2|0|90|400|30|3|0|0|80|0|82|270|60|4|0|14
ARM|Armenia|29|3|d|54|5.4|45|210|250|600|300|15|2.2|0|30|120|24|0|0|0|30|0|74|42|180|6|0|24
GEO|Georgia|40|3.7|h|50|5|21|0|140|400|240|6|1.6|0|30|40|8|0|0|0|0|0|66|28|80|4|0|24
SRB|Serbia|98|6.6|h|52|6|28|50|240|900|500|22|2.2|0|45|120|14|0|0|0|10|0|132|66|130|10|1|0
BLR|Belarus|78|9.1|a|58|6|48|290|490|1500|650|58|2.3|0|60|80|60|0|0|0|80|0|140|26|50|3|2|-88
BGR|Bulgaria|125|6.4|d|56|6.4|37|3|90|900|350|26|2.2|0|30|40|14|6|0|0|10|0|136|60|140|4|2|80
MMR|Myanmar|70|55|a|20|4.2|150|0|400|900|1000|90|2|0|80|120|20|10|2|0|20|0|112|100|90|280|0|-40
LKA|Sri Lanka|95|22|d|54|4.6|250|6|62|700|300|10|1.6|0|40|20|0|3|0|0|0|0|82|32|30|20|0|4
NPL|Nepal|46|31|d|44|3.8|96|0|0|250|100|0|1|0|12|0|0|0|0|0|0|0|84|50|10|2|0|6
UZB|Uzbekistan|135|38|a|62|5|48|0|340|900|480|40|2.1|0|60|40|14|0|0|0|10|0|102|92|140|30|0|-22
TKM|Turkmenistan|75|7.6|a|64|4.4|36|0|650|1800|560|45|2|0|20|40|20|2|0|0|0|0|80|460|30|4|0|-24
MNG|Mongolia|26|3.6|d|66|4.4|10|137|170|600|300|2|1.6|0|12|0|4|0|0|0|0|0|110|240|520|120|0|14
SDN|Sudan|32|52|a|8|3.8|180|0|400|700|700|45|2|0|50|120|10|0|0|0|10|0|70|56|90|10|0|-22
SDS|South Sudan|6|12|a|10|2.6|90|0|80|100|100|0|1|0|10|0|0|0|0|0|0|0|50|260|10|4|0|0
SOM|Somalia|13|20|h|10|2.6|30|0|0|300|20|0|1|0|0|10|0|0|0|0|0|0|40|20|10|4|0|14
ERI|Eritrea|3|3.6|a|46|3|200|120|270|300|600|12|1.8|0|12|0|4|0|0|0|0|0|40|20|80|8|0|-60
LBY|Libya|48|7.5|h|14|4.2|80|0|300|900|600|20|1.6|0|30|80|14|2|0|0|0|0|20|700|20|4|0|0
TUN|Tunisia|58|12.4|h|46|5|36|0|180|700|180|12|1.4|0|80|10|0|4|0|0|0|0|58|46|60|8|1|26
COD|DR Congo|82|113|h|18|3.2|135|0|180|400|400|8|1.8|0|30|20|0|0|0|0|0|0|66|60|640|60|0|0
RWA|Rwanda|16|14.6|a|60|4.4|33|2|34|200|180|0|1|0|14|20|4|0|0|0|0|0|80|30|120|60|0|10
UGA|Uganda|66|51|a|48|4|45|10|240|400|400|12|2.4|0|30|10|4|0|0|0|0|0|104|40|40|40|0|2
TZA|Tanzania|88|70|h|50|4|27|80|50|180|300|16|2|0|12|10|0|0|0|0|0|0|104|40|120|50|0|0
MOZ|Mozambique|24|35|h|36|3.4|11|0|60|300|120|2|1|0|6|0|0|0|0|0|0|0|74|280|130|40|0|4
ZWE|Zimbabwe|45|17|a|36|4|29|0|40|300|240|10|1.6|0|24|0|0|0|0|0|0|0|72|76|260|70|0|-36
ZMB|Zambia|32|22|d|52|3.8|15|3|30|200|180|20|1.6|0|24|0|0|0|0|0|0|0|96|70|520|40|0|14
NER|Niger|24|28|a|20|3|33|0|0|300|40|2|1|0|10|10|0|0|0|0|0|0|76|90|40|40|0|-34
MLI|Mali|28|25|a|16|3|40|0|20|400|60|4|1|0|12|14|0|0|0|0|0|0|84|40|180|40|0|-46
BFA|Burkina Faso|27|24|a|18|3|20|0|0|300|20|3|1|0|10|14|0|0|0|0|0|0|80|20|160|20|0|-44
CIV|Ivory Coast|105|32.7|d|54|4|27|0|10|200|20|2|1|0|12|4|0|0|0|0|0|0|96|66|40|10|0|32
GHA|Ghana|110|35|d|60|4.4|16|0|0|200|60|4|1|0|18|4|0|0|0|0|0|0|82|90|160|30|0|40
SEN|Senegal|38|19|d|56|4.2|17|0|0|250|40|0|1|0|12|4|0|0|0|0|0|0|64|80|80|10|0|24
KHM|Cambodia|52|18|a|58|4|124|0|600|700|600|0|1|0|20|10|10|2|0|0|0|0|120|40|20|30|0|-34
LAO|Laos|17|7.9|a|60|3.6|29|0|40|80|100|4|2|0|24|0|0|0|0|0|0|0|108|140|120|180|0|-36
KOS|Kosovo|12|1.6|d|52|4.8|4|1|0|70|10|0|1|0|0|6|0|0|0|0|0|0|60|56|120|4|0|74
CYP|Cyprus|41|0.95|d|72|6.8|12|50|130|400|200|0|1|0|14|16|10|0|0|0|0|0|56|8|40|2|0|60
CYN|Northern Cyprus|6|0.4|d|56|5|4|26|0|40|20|0|1|0|0|4|0|0|0|0|0|0|50|4|10|1|0|30
PSX|Palestine|14|5.6|h|10|4|12|0|0|10|10|0|1|0|0|10|0|0|0|0|40|0|30|4|2|0|0|-10
LTU|Lithuania|98|2.9|d|74|7.2|23|7|0|300|100|0|1|0|8|60|6|3|0|0|10|0|140|30|30|1|4|94
LVA|Latvia|50|1.8|d|72|6.8|8|36|0|150|70|0|1|0|8|60|3|2|0|0|0|0|132|40|20|1|2|94
EST|Estonia|48|1.4|d|78|7.4|8|41|0|180|80|0|1|0|4|60|3|2|0|0|20|0|100|66|20|4|6|94
SVK|Slovakia|155|5.4|d|58|7|17|0|22|450|80|14|2.9|0|24|30|5|0|0|0|0|0|100|46|110|2|5|58
HRV|Croatia|105|3.8|d|68|6.8|15|21|75|400|130|12|2.7|0|34|30|3|3|0|0|0|0|86|52|40|2|2|80
BHR|Bahrain|50|1.6|m|60|6|8|0|100|700|90|32|2.8|0|50|20|10|4|0|0|20|0|8|130|220|1|0|46
OMN|Oman|110|5.4|m|74|6|43|0|110|700|230|45|2.5|0|50|20|14|5|0|0|20|0|32|370|80|4|0|14
BOL|Bolivia|55|12.6|d|38|4.2|34|0|54|250|140|0|1|0|30|0|0|0|0|0|0|0|110|140|360|90|0|6
ECU|Ecuador|135|18.3|d|40|4.8|41|118|30|300|140|10|1.6|0|50|10|4|2|2|0|0|0|140|140|110|10|0|36
URY|Uruguay|88|3.5|d|80|5.6|21|0|15|300|60|0|1|0|16|0|0|2|0|0|0|0|320|70|20|10|0|40
PRY|Paraguay|50|7|d|60|4.4|14|164|3|100|60|0|1|0|10|0|0|0|0|0|0|0|280|150|10|4|0|40
GUY|Guyana|30|0.84|d|62|4.2|4|1|0|20|10|0|1|0|4|0|0|0|0|0|0|0|130|900|200|10|0|40
PAN|Panama|95|4.6|d|64|5|0|26|0|80|0|0|1|0|20|0|0|0|0|0|0|0|72|20|60|4|0|52
CRI|Costa Rica|110|5.2|d|74|5.4|0|10|0|20|0|0|1|0|6|0|0|0|0|0|0|0|110|50|10|2|10|52
DOM|Dominican Republic|135|11.5|d|62|4.8|56|0|12|100|60|0|1|0|30|0|0|0|0|0|0|0|80|20|120|4|0|48
HTI|Haiti|28|11.9|h|8|2.4|2|0|0|10|0|0|1|0|0|0|0|0|0|0|0|0|40|20|10|1|0|30
ISL|Iceland|42|0.4|d|92|8|0|1|0|0|0|0|1|0|6|0|0|2|0|0|0|0|80|130|240|2|0|82
LUX|Luxembourg|105|0.68|d|90|8|1|0|0|80|6|0|1|0|2|10|0|0|0|0|0|0|40|12|60|1|6|88
BRN|Brunei|16|0.47|m|84|5.6|7|1|0|80|10|0|1|0|14|4|2|3|0|0|0|0|14|480|10|1|0|20
PNG|Papua New Guinea|33|10.8|d|36|3.2|4|0|0|0|0|0|1|0|3|0|0|0|0|0|0|0|96|230|380|40|0|44`;
const LIST = C.split('\n').map(l => l.split('|'));
const GOV = { d: ['Democracy', '🗳️'], h: ['Mixed system', '⚖️'], a: ['Autocracy', '🎖️'], m: ['Monarchy', '👑'] };
const BLOCS = [
  { id: 'nato', name: 'NATO', icon: '🧭', color: '#3d7bd9', lead: 'USA', def: 1, m: 'USA CAN GBR FRA DEU ITA ESP PRT NLD BEL LUX DNK NOR ISL SWE FIN POL CZE SVK HUN ROU BGR GRC TUR ALB HRV SVN MNE MKD EST LVA LTU' },
  { id: 'eu', name: 'European Union', icon: '⭐', color: '#3558c4', lead: 'DEU', trade: 1, soft: 1, m: 'FRA DEU ITA ESP PRT NLD BEL LUX DNK SWE FIN POL CZE SVK HUN ROU BGR GRC HRV SVN EST LVA LTU IRL AUT CYP MLT' },
  { id: 'csto', name: 'CSTO', icon: '🛡️', color: '#b5403a', lead: 'RUS', def: 1, m: 'RUS BLR KAZ KGZ TJK' },
  { id: 'gcc', name: 'Gulf Council', icon: '🏜️', color: '#c79a3b', lead: 'SAU', def: 1, trade: 1, m: 'SAU ARE QAT KWT BHR OMN' },
  { id: 'asean', name: 'ASEAN', icon: '🌾', color: '#3fa37a', lead: 'IDN', trade: 1, m: 'IDN MYS SGP THA VNM PHL BRN KHM LAO MMR TLS' },
  { id: 'mercosur', name: 'Mercosur', icon: '🌎', color: '#4fa8c9', lead: 'BRA', trade: 1, m: 'BRA ARG URY PRY BOL' },
  { id: 'ots', name: 'Turkic States', icon: '🐺', color: '#2fa5a5', lead: 'TUR', trade: 1, m: 'TUR AZE KAZ KGZ UZB' },
  { id: 'ecowas', name: 'ECOWAS', icon: '🦁', color: '#d07f3a', lead: 'NGA', trade: 1, m: 'NGA GHA CIV SEN BEN TGO GIN GNB SLE LBR GMB CPV' },
  { id: 'aes', name: 'Sahel States', icon: '🏺', color: '#96603a', lead: 'MLI', def: 1, m: 'MLI BFA NER' }
];
const PACTS = 'USA-JPN USA-KOR USA-PHL USA-AUS AUS-NZL RUS-PRK CHN-PRK TUR-AZE TUR-CYN PAK-SAU GRC-FRA FRA-ARE GBR-CYP USA-ISR RUS-SRB:0 USA-TWN:g USA-PAN'.split(' ');   // :g = guarantee, :0 = friendly only
const REL = 'RUS-UKR:-100 USA-RUS:-55 USA-CHN:-45 USA-IRN:-88 ISR-IRN:-100 CHN-TWN:-80 CHN-JPN:-50 CHN-IND:-28 IND-PAK:-85 KOR-PRK:-88 USA-PRK:-78 JPN-PRK:-85 RUS-CHN:70 RUS-BLR:88 RUS-IRN:58 RUS-PRK:78 RUS-IND:42 RUS-TUR:16 USA-ISR:80 USA-GBR:80 USA-CAN:48 USA-MEX:28 USA-CUB:-70 USA-VEN:-25 USA-JPN:80 USA-KOR:78 USA-AUS:82 USA-SAU:52 USA-TUR:38 USA-IND:32 TUR-AZE:95 TUR-CYN:98 TUR-GRC:-26 TUR-CYP:-68 TUR-ISR:-58 TUR-SYR:48 TUR-QAT:72 TUR-PAK:72 TUR-UKR:42 TUR-ARM:4 TUR-LBY:46 TUR-SOM:62 TUR-KAZ:52 TUR-UZB:52 TUR-DEU:34 TUR-FRA:-2 TUR-EGY:28 TUR-SAU:38 TUR-IRN:4 TUR-IRQ:22 TUR-GBR:48 TUR-HUN:52 TUR-ESP:50 TUR-ITA:44 TUR-BIH:62 TUR-ALB:58 TUR-KOS:58 TUR-GEO:46 GRC-CYP:96 GRC-MKD:6 ISR-SYR:-60 ISR-LBN:-66 ISR-PSX:-94 ISR-YEM:-88 ISR-EGY:6 ISR-JOR:8 ISR-ARE:32 ISR-QAT:-40 SAU-IRN:-32 SAU-YEM:-30 ARE-IRN:-42 AZE-ARM:-46 AZE-RUS:-10 SRB-KOS:-86 SRB-RUS:46 SRB-HRV:-16 SRB-BIH:-24 RUS-POL:-84 RUS-LTU:-84 RUS-LVA:-84 RUS-EST:-84 RUS-GBR:-82 RUS-DEU:-66 RUS-FRA:-68 RUS-FIN:-76 RUS-SWE:-74 RUS-GEO:-20 RUS-MDA:-52 RUS-ROU:-70 RUS-JPN:-58 RUS-HUN:12 RUS-SVK:2 RUS-KAZ:44 BLR-UKR:-80 BLR-POL:-66 BLR-LTU:-68 CHN-PAK:82 CHN-PRK:56 CHN-PHL:-50 CHN-VNM:-4 CHN-AUS:-14 CHN-KOR:-8 IND-BGD:-14 IND-FRA:58 IND-ISR:54 IND-NPL:26 IND-LKA:34 PAK-AFG:-55 THA-KHM:-60 ETH-ERI:-58 ETH-SOM:-24 ETH-EGY:-46 ETH-SDN:-22 EGY-SDN:36 MAR-DZA:-72 DZA-FRA:-36 RWA-COD:-78 RWA-UGA:-4 VEN-GUY:-60 VEN-COL:-14 ARG-GBR:-24 ARG-CHL:20 SDN-SDS:-24 SDN-ARE:-60 MLI-FRA:-50 NER-FRA:-52 BFA-FRA:-48 MLI-DZA:-46 IRN-IRQ:36 IRN-AFG:-10 IRN-PAK:-4 KOR-JPN:26 UKR-POL:46 UKR-HUN:-44 UKR-GBR:86 UKR-DEU:76 UKR-FRA:74 UKR-USA:42 UKR-CHN:-24 UKR-PRK:-90 UKR-IRN:-80 QAT-SAU:32 FRA-DEU:78 DEU-POL:42 USA-DNK:20 USA-ZAF:-34 USA-COL:22 USA-BRA:16 CHN-MMR:42 KGZ-TJK:8 UZB-KAZ:48 SYR-LBN:8 SYR-IRN:-62 JOR-PSX:42 EGY-PSX:40'.split(' ').map(x => { const [p, v] = x.split(':'), [a, b] = p.split('-'); return [a, b, +v]; });
// who says a place should be theirs. region name, or * for the whole country
const CLAIMS = [['CHN', 'TWN', '*'], ['UKR', 'UKR', 'Crimea'], ['PAK', 'IND', 'Srinagar'], ['ARG', 'GBR', 'Falkland Islands'], ['SRB', 'KOS', '*'], ['CYP', 'CYN', '*'], ['VEN', 'GUY', '*'], ['PRK', 'KOR', '*'], ['KOR', 'PRK', '*'], ['PSX', 'ISR', 'Jerusalem'], ['ISR', 'PSX', '*'], ['KHM', 'THA', ''], ['SDN', 'SDS', '*']];
const HELD = { RUS: ['Crimea', 'Donetsk', 'Luhansk', 'Kherson', 'Zaporizhzhia'] };   // Ukrainian regions mostly held by Russia
const RENAME = { 'TUR:Tarsus': 'Mersin', 'TUR:Elâzığ': 'Elazığ', 'TUR:Corum': 'Çorum', 'GBR:Southend-on-Sea': 'Norwich', 'UKR:Odessa': 'Odesa', 'KOR:Incheon': 'Incheon' };

/* ---------- equipment ---------- */
// p power, cost $B each, week = most a normal industry builds in a year per $B, up yearly upkeep share, lv = [name, year at the leading edge]
const EQ = {
  inf: { name: 'Soldier kit', one: 'soldier kit', icon: '🪖', soft: 1, lv: [['Rifles and radios', 1980], ['Body armour', 1995], ['Night vision', 2005], ['Networked soldier', 2020], ['Smart rifles', 2030], ['Exoskeleton', 2040], ['Robot squadmate', 2052], ['Invisible soldier', 2066]] },
  tank: { name: 'Tanks', one: 'tank', icon: '🛡️', p: 0.045, cost: 0.012, lv: [['1st generation', 1950], ['2nd generation', 1970], ['3rd generation', 1985], ['3rd generation plus', 2010], ['4th generation', 2028], ['Hybrid with drones', 2038], ['Unmanned heavy', 2050], ['Railgun tank', 2065]] },
  afv: { name: 'Armoured vehicles', one: 'armoured vehicle', icon: '🚙', p: 0.014, cost: 0.005, lv: [['Steel carrier', 1960], ['Fighting vehicle', 1978], ['Modular armour', 1998], ['Active protection', 2015], ['Optional crew', 2029], ['Robot wingman', 2040], ['Swarm carrier', 2052], ['Hover assault', 2068]] },
  art: { name: 'Artillery', one: 'gun', icon: '💥', p: 0.034, cost: 0.006, lv: [['Towed gun', 1950], ['Self-propelled', 1975], ['Computer aimed', 1995], ['Guided shells', 2012], ['Long range rockets', 2026], ['Auto battery', 2037], ['Hypervelocity', 2050], ['Orbital aimed', 2064]] },
  heli: { name: 'Helicopters', one: 'helicopter', icon: '🚁', p: 0.075, cost: 0.032, lv: [['Transport', 1965], ['Gunship', 1980], ['Night attack', 1996], ['Digital', 2012], ['Tilt-rotor attack', 2030], ['Quiet coaxial', 2040], ['Pilotless', 2050], ['Jet lift', 2064]] },
  sam: { name: 'Air defence', one: 'battery', icon: '📡', p: 1, cost: 0.35, lv: [['Radar missiles', 1965], ['Mobile battery', 1982], ['Long range', 1998], ['Hits missiles', 2014], ['Layered shield', 2028], ['Laser shield', 2038], ['Hypersonic killer', 2048], ['Dome', 2062]] },
  jet: { name: 'Fighter jets', one: 'fighter jet', icon: '✈️', p: 1, cost: 0.085, lv: [['3rd generation', 1968], ['4th generation', 1985], ['4.5 generation', 2005], ['5th generation', 2018], ['6th generation', 2035], ['7th generation', 2048], ['Near space', 2062], ['8th generation', 2076]] },
  bomb: { name: 'Bombers', one: 'bomber', icon: '🛩️', p: 3, cost: 0.45, lv: [['Heavy bomber', 1960], ['Swing wing', 1985], ['Cruise carrier', 2000], ['Stealth bomber', 2010], ['Stealth, new era', 2028], ['Pilotless', 2040], ['Hypersonic', 2052], ['Orbital glider', 2070]] },
  drone: { name: 'Combat drones', one: 'drone', icon: '🛸', p: 0.012, cost: 0.003, lv: [['Scout', 1995], ['Armed drone', 2008], ['Strike drone', 2018], ['Long range swarm', 2025], ['Loyal wingman', 2031], ['AI swarm', 2038], ['Stealth swarm', 2048], ['Self-building swarm', 2064]] },
  ship: { name: 'Warships', one: 'warship', icon: '🚢', p: 1, cost: 0.9, sea: 1, lv: [['Gun frigate', 1960], ['Missile frigate', 1980], ['Air defence destroyer', 1998], ['Stealth frigate', 2012], ['Large destroyer', 2027], ['Laser destroyer', 2038], ['Drone mothership', 2050], ['Submersible cruiser', 2066]] },
  sub: { name: 'Submarines', one: 'submarine', icon: '🌊', p: 1.3, cost: 1.1, sea: 1, lv: [['Diesel', 1960], ['Quiet diesel', 1985], ['Air independent', 2002], ['Nuclear or lithium', 2015], ['Silent hunter', 2030], ['Drone pack', 2041], ['Deep crewless', 2053], ['Supercavitating', 2070]] },
  carr: { name: 'Aircraft carriers', one: 'carrier', icon: '🛳️', p: 7, cost: 7, sea: 1, lv: [['Helicopter carrier', 1965], ['Ski-jump carrier', 1985], ['Fleet carrier', 1998], ['Electric catapult', 2017], ['Drone carrier', 2030], ['Stealth carrier', 2043], ['Semi-submerged', 2056], ['Flying fleet', 2075]] },
  miss: { name: 'Missiles', one: 'missile', icon: '🚀', p: 0.02, cost: 0.003, lv: [['Rockets', 1960], ['Ballistic', 1980], ['Cruise', 1995], ['Precision', 2010], ['Hypersonic', 2024], ['Manoeuvring hypersonic', 2034], ['Swarm warheads', 2046], ['Global strike', 2060]] }
};
const FOCUS = {   // what a design is good at: [name, power, cost, extra]
  tank: [['Balanced', 1, 1], ['Armour', 1.16, 1.2], ['Speed', 0.96, 0.92, 'fast'], ['Cheap and many', 0.84, 0.68]], afv: [['Balanced', 1, 1], ['Anti-tank', 1.14, 1.18], ['Troop carrier', 0.94, 0.86], ['Cheap and many', 0.82, 0.66]], art: [['Balanced', 1, 1], ['Long range', 1.17, 1.22], ['Fast firing', 1.08, 1.1], ['Cheap and many', 0.84, 0.68]],
  heli: [['Balanced', 1, 1], ['Gunship', 1.16, 1.2], ['Naval', 1, 1.05], ['Cheap and many', 0.84, 0.7]], sam: [['Balanced', 1, 1], ['Long range', 1.18, 1.25], ['Anti-drone', 1.08, 1], ['Cheap and many', 0.82, 0.66]], jet: [['Multirole', 1, 1], ['Air superiority', 1.18, 1.24], ['Stealth', 1.26, 1.45], ['Ground attack', 0.96, 0.9, 'cas'], ['Cheap and many', 0.8, 0.62]],
  bomb: [['Balanced', 1, 1], ['Stealth', 1.25, 1.42], ['Heavy load', 1.16, 1.16], ['Cheap and many', 0.82, 0.68]], drone: [['Balanced', 1, 1], ['Long range', 1.14, 1.2], ['Kamikaze', 1.06, 0.78], ['Cheap and many', 0.76, 0.5]], ship: [['Balanced', 1, 1], ['Air defence', 1.15, 1.2], ['Submarine hunter', 1.08, 1.05], ['Cheap and many', 0.82, 0.68]],
  sub: [['Balanced', 1, 1], ['Silent', 1.2, 1.26], ['Missile carrier', 1.12, 1.18], ['Cheap and many', 0.82, 0.68]], carr: [['Balanced', 1, 1], ['Big deck', 1.22, 1.3], ['Light carrier', 0.68, 0.52]], miss: [['Balanced', 1, 1], ['Long range', 1.12, 1.22], ['Heavy warhead', 1.18, 1.2], ['Cheap and many', 0.8, 0.6]]
};
const MAKE = [['Rushed', 0.92, 0.9, 0.6], ['Careful', 1, 1, 1], ['No compromise', 1.12, 1.18, 1.6]];   // power, unit cost, development
const NAMED = {   // what some armies fly and drive today
  USA: { tank: 'M1A2 Abrams', afv: 'Bradley', art: 'M109', heli: 'Apache', sam: 'Patriot', jet: 'F-35 and F-16', bomb: 'B-2 and B-52', drone: 'MQ-9 Reaper', ship: 'Arleigh Burke', sub: 'Virginia', carr: 'Nimitz', miss: 'Tomahawk' }, RUS: { tank: 'T-90 and T-72', afv: 'BMP-3', art: 'Msta-S', heli: 'Ka-52', sam: 'S-400', jet: 'Su-35', bomb: 'Tu-160', drone: 'Geran-2', ship: 'Gorshkov', sub: 'Yasen', carr: 'Kuznetsov', miss: 'Iskander' }, CHN: { tank: 'Type 99', afv: 'ZBD-04', art: 'PLZ-05', heli: 'Z-10', sam: 'HQ-9', jet: 'J-20 and J-16', bomb: 'H-6', drone: 'Wing Loong', ship: 'Type 055', sub: 'Type 093', carr: 'Fujian', miss: 'DF-21' },
  TUR: { tank: 'Altay and Leopard 2', afv: 'Tulpar', art: 'Fırtına', heli: 'ATAK', sam: 'Siper', jet: 'F-16', drone: 'Bayraktar', ship: 'İstif', sub: 'Reis', carr: 'Anadolu', miss: 'Tayfun' }, GBR: { tank: 'Challenger 2', heli: 'Apache', jet: 'Typhoon and F-35', ship: 'Type 45', sub: 'Astute', carr: 'Queen Elizabeth', miss: 'Storm Shadow' }, FRA: { tank: 'Leclerc', afv: 'VBCI', art: 'Caesar', heli: 'Tigre', sam: 'SAMP/T', jet: 'Rafale', ship: 'FREMM', sub: 'Suffren', carr: 'Charles de Gaulle', miss: 'SCALP' }, DEU: { tank: 'Leopard 2', afv: 'Puma', art: 'PzH 2000', heli: 'Tiger', sam: 'IRIS-T', jet: 'Typhoon', ship: 'F125', sub: 'Type 212', miss: 'Taurus' }, ISR: { tank: 'Merkava', afv: 'Namer', sam: 'Iron Dome', jet: 'F-35I and F-15I', drone: 'Heron', miss: 'Jericho' }, KOR: { tank: 'K2 Black Panther', afv: 'K21', art: 'K9 Thunder', sam: 'Cheongung', jet: 'KF-21 and F-15K', ship: 'Sejong the Great', sub: 'Dosan Ahn Changho', miss: 'Hyunmoo' }, JPN: { tank: 'Type 10', jet: 'F-35 and F-15J', ship: 'Maya', sub: 'Taigei', carr: 'Izumo' }, IND: { tank: 'Arjun and T-90', art: 'K9 Vajra', heli: 'Prachand', sam: 'Akash', jet: 'Rafale and Su-30', ship: 'Kolkata', sub: 'Kalvari', carr: 'Vikrant', miss: 'BrahMos' }, IRN: { drone: 'Shahed-136', miss: 'Khorramshahr', jet: 'F-14 and MiG-29' }, UKR: { tank: 'T-64BV', art: 'Bohdana', drone: 'FP-1', jet: 'F-16 and MiG-29', miss: 'Neptune' }, GRC: { tank: 'Leopard 2', jet: 'Rafale and F-16', ship: 'Kimon', sub: 'Papanikolis' }, PAK: { tank: 'Al-Khalid', jet: 'JF-17 and J-10', miss: 'Shaheen' }, ITA: { tank: 'Ariete', jet: 'F-35 and Typhoon', carr: 'Trieste' }, SWE: { tank: 'Strv 122', art: 'Archer', jet: 'Gripen', sub: 'Gotland' }, PRK: { tank: 'Pokpung', miss: 'Hwasong' }, POL: { tank: 'K2 and Abrams', art: 'Krab' }, EGY: { tank: 'M1A1 Abrams', jet: 'Rafale and F-16', carr: 'Gamal Abdel Nasser' }, BRA: { jet: 'Gripen' }
};
/* ---------- technology besides weapons ---------- */
const TECH = { ind: ['Industry', '🏭', 'Factories make more', ['Automation', 'Robotics', 'Smart factories', 'Self-running plants', 'Molecular printing']], agri: ['Farming', '🌾', 'More food from the same land', ['Precision farming', 'Drought-proof seeds', 'Vertical farms', 'Lab meat', 'Desert farms']], ener: ['Energy', '⚡', 'More energy at home', ['Better grids', 'New reactors', 'Cheap storage', 'First fusion', 'Fusion everywhere']], mat: ['Materials', '⛏️', 'More metals and rare earths', ['Deep mining', 'Recycling', 'Seabed mining', 'New alloys', 'Asteroid ore']], elec: ['Electronics', '🔲', 'More chips, better weapons', ['Own chip design', '3 nm chips', 'Optical chips', 'Quantum parts', 'Thinking machines']], med: ['Health', '🩺', 'Happier people, faster growth', ['Digital hospitals', 'Gene therapy', 'Cancer vaccines', 'Grown organs', 'Long life']], intel: ['Intelligence', '🕵️', 'Better spies and cyber attacks', ['Signals network', 'Cyber command', 'AI analysts', 'Quantum codes', 'Total picture']], log: ['Logistics', '🚛', 'Armies recover faster and fight better abroad', ['Railheads', 'Heavy airlift', 'Drone supply', 'Automatic depots', 'Anywhere in a day']], space: ['Space', '🛰️', 'Satellites guide your weapons', ['Spy satellites', 'Own navigation', 'Space command', 'Orbital shield', 'Moon base']], nuke: ['Nuclear programme', '☢️', 'Opens the way to the bomb. The world will not like it', ['Enrichment', 'First warhead', 'Submarine deterrent']] };
const BUILD = { infra: ['Infrastructure', '🛣️', 1.0, 40, 'Growth, supply and calmer people'], fact: ['Factory', '🏭', 1.6, 44, 'Bigger economy'], arms: ['Arms plant', '🔩', 1.4, 48, 'Builds more weapons at once'], farm: ['Farms', '🌾', 0.6, 26, 'Food'], power: ['Power plant', '⚡', 1.5, 52, 'Energy'], mine: ['Mine', '⛏️', 1.1, 40, 'Metals and rare earths'], fab: ['Chip plant', '🔲', 3.2, 72, 'Chips'], fort: ['Fortress', '🧱', 0.7, 30, 'Defenders fight better here'], base: ['Military base', '🎯', 0.9, 36, 'Air power and supply nearby'] };
const LAWS = { draft: { name: 'Army service', opts: ['Volunteers', 'Short service', 'Long service', 'Everybody'], text: ['Small, keen army', 'More reserves', 'Big army, slower economy', 'Huge army, unhappy families'] }, econ: { name: 'Economy', opts: ['Peace', 'Ready', 'War'], text: ['Best growth', 'Arms plants +35%, growth a little slower', 'Arms plants +90%, growth much slower'] }, occ: { name: 'Occupied places', opts: ['Gentle', 'Firm', 'Harsh'], text: ['Little income, resistance fades', 'Normal', 'More income now, more hatred later, and the world is watching'] } };
const LEVELS = { tax: ['Very low', 'Low', 'Normal', 'High', 'Very high'], social: ['Bare', 'Lean', 'Normal', 'Ample', 'Lavish'], infra: ['None', 'Little', 'Normal', 'A lot', 'Huge'], research: ['None', 'Little', 'Normal', 'A lot', 'Huge'], pay: ['Poor', 'Normal', 'Good'] };
const SPY = [['steal', '📐', 'Steal plans', 'Speeds up one of your studies'], ['sabo', '🧨', 'Sabotage a factory', 'Damages one of their regions'], ['oppo', '📣', 'Fund the opposition', 'Their stability falls'], ['rebels', '✊', 'Arm rebels', 'Resistance grows in places they hold'], ['smear', '📰', 'Spread rumours', 'The world likes them less']];
const EVENTS = [
  { id: 'quake', icon: '🏚️', title: 'Earthquake near {region}', text: 'Many buildings fell. Rescue teams are on the way.', opts: [{ t: 'Send everything we have', c: 0.004, ap: 5, say: 'Tents, soup and soldiers arrive within a day. People will remember.' }, { t: 'The region must cope', ap: -7, dmg: 25, say: 'They cope, slowly and angrily.' }] },
  { id: 'strike', icon: '✊', title: 'A general strike', text: 'Trains stop and rubbish piles up. Workers want more pay.', opts: [{ t: 'Raise pay', c: 0.005, ap: 5, say: 'The trains run again. Some are even on time.' }, { t: 'Wait them out', ap: -4, st: -4, say: 'It smells for three weeks.' }] },
  { id: 'border', icon: '🚧', title: 'Shots at the border', text: 'Soldiers from {enemy} crossed the line by 200 metres. They say their map was upside down.', opts: [{ t: 'Protest loudly', rel: -8, ap: 2, say: 'Ambassadors are called in, one after another.' }, { t: 'Accept the map story', rel: 6, ap: -3, say: 'You send them a compass.' }] },
  { id: 'pipe', icon: '🛢️', title: 'Oil under the hills', text: 'Drillers near {region} found a large field.', opts: [{ t: 'Drill it ourselves', c: 0.003, do: 'oil', say: 'It will take a while, but it is ours.' }, { t: 'Sell the rights', cash: 0.004, say: 'Quick money, and a foreign flag on the gate.' }] },
  { id: 'spy', icon: '🕵️', title: 'A spy at the opera', text: 'You caught an agent of {enemy} with your radar plans in a violin case.', opts: [{ t: 'Swap him for ours', rel: 6, say: 'Two men in long coats pass each other on a bridge.' }, { t: 'Put him on television', rel: -14, ap: 4, say: 'He plays the violin rather well.' }] },
  { id: 'brain', icon: '🎓', title: 'Scientists are leaving', text: 'Foreign laboratories pay three times more.', opts: [{ t: 'Match the offers', c: 0.002, do: 'boost', say: 'They stay, and bring a friend.' }, { t: 'Wish them luck', do: 'slow', say: 'They send postcards.' }] },
  { id: 'refuge', icon: '🧳', title: 'Refugees at the border', text: 'Thousands wait in the rain.', war: 1, opts: [{ t: 'Open the gate', c: 0.002, ap: -3, inf: -4, say: 'A doctor among them saves your minister a year later.' }, { t: 'Keep it closed', ap: 1, inf: 3, say: 'The photographs go around the world.' }] },
  { id: 'offer', icon: '🛠️', title: 'An arms fair', text: 'Your stand is full of visitors. {friend} wants to buy.', opts: [{ t: 'Sell to them', cash: 0.003, rel2: 6, say: 'They take six of everything.' }, { t: 'Not for sale', say: 'They buy somewhere else.' }] },
  { id: 'flood', icon: '🌊', title: 'Floods in {region}', text: 'The river does not care about budgets.', opts: [{ t: 'Rebuild it better', c: 0.003, ap: 4, say: 'The new bridge is named after a cow that was rescued there.' }, { t: 'Patch it', dmg: 18, ap: -2, say: 'It will do until next year.' }] },
  { id: 'general', icon: '🎖️', title: 'A popular general', text: 'He gives many interviews. Some call him the next leader.', opts: [{ t: 'Send him to a warm embassy', st: 2, say: 'He writes that the beach is adequate.' }, { t: 'Give him a medal', do: 'coup', say: 'He salutes a little too long.' }] },
  { id: 'hack', icon: '💻', title: 'Every screen goes dark', text: 'Banks and ministries are offline. The trail leads to {enemy}.', opts: [{ t: 'Hit back', rel: -12, ap: 3, say: 'Their weather service shows snow in July.' }, { t: 'Pay the experts', c: 0.002, say: 'The password was password.' }] },
  { id: 'games', icon: '🏅', title: 'Host the Games?', text: 'The committee likes your bid.', opts: [{ t: 'Yes', c: 0.008, ap: 6, inf: -5, say: 'For two weeks everybody loves you.' }, { t: 'Too expensive', say: 'You watch them on television.' }] }
];
const STEPS = [{ t: 'Start building something', k: 'built', at: 1 }, { t: 'Study a new technology', k: 'tech', at: 1 }, { t: 'Sign a treaty', k: 'treaty', at: 1 }, { t: 'Design your own weapon', k: 'design', at: 1 }, { t: 'Reach an approval of 65', k: 'approval', at: 65 }, { t: 'Order 100 new weapons', k: 'made', at: 100 }, { t: 'Grow the economy by a quarter', k: 'grow', at: 1.25 }, { t: 'Climb five places in the power table', k: 'climb', at: 5 }, { t: 'Lead a new weapon generation', k: 'lead', at: 1 }, { t: 'Finish a war on your terms', k: 'won', at: 1 }, { t: 'Lead a bloc of five countries', k: 'bloc', at: 5 }, { t: 'Double the economy', k: 'grow', at: 2 }, { t: 'Become one of the five great powers', k: 'rank', at: 5 }, { t: 'Put a satellite army in space', k: 'space', at: 3 }, { t: 'Become the strongest country in the world', k: 'rank', at: 1 }];
const data = { START, WEEKS, GOODS, LIST, GOV, BLOCS, PACTS, REL, CLAIMS, HELD, RENAME, EQ, FOCUS, MAKE, NAMED, TECH, BUILD, LAWS, LEVELS, SPY, EVENTS, STEPS };
if (typeof module !== 'undefined') module.exports = data; else root.Data = data;
})(this);

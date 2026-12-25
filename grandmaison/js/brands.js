// Every real name in the game lives in this one file, so they are easy to swap for invented ones.
// All numbers are made up for the game. They say nothing about the real companies.
(function (root) {
// name, owner ('' = independent), desirability, awareness, reach (0-1), strength per category [watches, bags, fragrance, ready-to-wear]
const BRANDS = [
  ['Louis Vuitton', 'LVMH', 82, 97, 0.95, [0.1, 1.5, 0.3, 0.6]], ['Dior', 'LVMH', 84, 95, 0.85, [0.1, 0.9, 1.5, 1]], ['Fendi', 'LVMH', 72, 80, 0.6, [0, 0.8, 0.2, 0.6]],
  ['Celine', 'LVMH', 74, 74, 0.5, [0, 0.9, 0.1, 0.7]], ['Loewe', 'LVMH', 76, 62, 0.4, [0, 0.9, 0.3, 0.6]], ['Givenchy', 'LVMH', 64, 80, 0.5, [0, 0.4, 1, 0.6]], ['Loro Piana', 'LVMH', 86, 52, 0.4, [0, 0.4, 0, 0.9]],
  ['TAG Heuer', 'LVMH', 56, 82, 0.7, [0.8, 0, 0, 0]], ['Hublot', 'LVMH', 62, 74, 0.5, [0.8, 0, 0, 0]], ['Zenith', 'LVMH', 64, 48, 0.35, [0.5, 0, 0, 0]], ['Bulgari', 'LVMH', 78, 86, 0.6, [0.6, 0.3, 0.6, 0]],
  ['Cartier', 'Richemont', 88, 96, 0.85, [1.5, 0.3, 0.3, 0]], ['IWC', 'Richemont', 70, 66, 0.5, [0.8, 0, 0, 0]], ['Jaeger-LeCoultre', 'Richemont', 78, 60, 0.45, [0.8, 0, 0, 0]], ['Vacheron Constantin', 'Richemont', 88, 54, 0.35, [0.8, 0, 0, 0]],
  ['Panerai', 'Richemont', 66, 58, 0.45, [0.6, 0, 0, 0]], ['Chloé', 'Richemont', 66, 70, 0.45, [0, 0.7, 0.8, 0.6]], ['Dunhill', 'Richemont', 56, 58, 0.35, [0, 0.3, 0.3, 0.4]],
  ['Gucci', 'Kering', 70, 96, 0.9, [0.1, 1.3, 0.8, 1]], ['Saint Laurent', 'Kering', 76, 90, 0.7, [0, 1, 1.1, 0.8]], ['Bottega Veneta', 'Kering', 80, 66, 0.45, [0, 1, 0.1, 0.5]], ['Balenciaga', 'Kering', 66, 80, 0.5, [0, 0.7, 0.1, 0.8]],
  ['Omega', 'Swatch Group', 74, 92, 0.8, [1.2, 0, 0, 0]], ['Longines', 'Swatch Group', 54, 76, 0.75, [0.9, 0, 0, 0]], ['Breguet', 'Swatch Group', 82, 50, 0.3, [0.6, 0, 0, 0]], ['Blancpain', 'Swatch Group', 76, 46, 0.3, [0.5, 0, 0, 0]],
  ['Prada', 'Prada Group', 80, 92, 0.7, [0, 1, 0.8, 0.9]], ['Miu Miu', 'Prada Group', 82, 74, 0.45, [0, 0.8, 0.2, 0.8]],
  ['Carolina Herrera', 'Puig', 56, 72, 0.5, [0, 0.2, 1.2, 0.3]], ['Rabanne', 'Puig', 54, 74, 0.5, [0, 0.2, 1.2, 0.3]], ['Jean Paul Gaultier', 'Puig', 64, 78, 0.45, [0, 0, 1.1, 0.3]],
  ['Tom Ford', 'Estée Lauder', 76, 80, 0.5, [0, 0.2, 1.1, 0.5]], ['Jo Malone', 'Estée Lauder', 68, 70, 0.5, [0, 0, 0.9, 0]], ['Le Labo', 'Estée Lauder', 78, 52, 0.35, [0, 0, 0.8, 0]],
  ['Rolex', '', 95, 98, 0.9, [2, 0, 0, 0]], ['Patek Philippe', '', 97, 80, 0.45, [1.2, 0, 0, 0]], ['Audemars Piguet', '', 93, 76, 0.4, [1.1, 0, 0, 0]], ['Breitling', '', 64, 74, 0.6, [0.8, 0, 0, 0]], ['Tudor', '', 68, 60, 0.5, [0.6, 0, 0, 0]],
  ['Hermès', '', 97, 94, 0.7, [0.3, 2, 0.6, 0.7]], ['Chanel', '', 92, 98, 0.8, [0.3, 1.4, 1.8, 1]], ['Goyard', '', 88, 48, 0.25, [0, 0.8, 0, 0]], ['Delvaux', '', 76, 34, 0.2, [0, 0.6, 0, 0]], ['Longchamp', '', 50, 76, 0.7, [0, 0.8, 0, 0.1]], ['Mulberry', '', 54, 54, 0.35, [0, 0.5, 0, 0.1]],
  ['Coach', '', 48, 88, 0.85, [0, 1, 0.3, 0.2]], ['Creed', '', 84, 58, 0.35, [0, 0, 1, 0]], ['Burberry', '', 62, 90, 0.7, [0, 0.6, 0.7, 1]], ['Armani', '', 64, 94, 0.8, [0.2, 0.2, 1.3, 1]], ['Dolce & Gabbana', '', 64, 88, 0.6, [0, 0.4, 1.1, 0.8]],
  ['Versace', '', 62, 92, 0.6, [0.1, 0.3, 1, 0.8]], ['Valentino', '', 74, 82, 0.5, [0, 0.6, 0.6, 0.9]], ['Ferragamo', '', 60, 72, 0.5, [0, 0.6, 0.3, 0.5]], ['Max Mara', '', 68, 64, 0.5, [0, 0.2, 0, 0.9]], ['Brunello Cucinelli', '', 82, 54, 0.35, [0, 0.2, 0, 0.9]],
  ['Ralph Lauren', '', 58, 94, 0.9, [0, 0.3, 0.7, 1.3]], ['Moncler', '', 72, 76, 0.55, [0, 0.1, 0, 1]]
];
if (typeof module !== 'undefined') module.exports = { BRANDS }; else root.Brands = { BRANDS };
})(this);

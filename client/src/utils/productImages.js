// Product photos (Week 2 assets, kept in Week 5).
//
// The photos are real image files in ../assets/, imported in code —
// see ../assets/README.txt for each photo's source. The backend API
// does not store images, so the frontend matches a photo to a product
// by its SKU. Products without a matching photo (e.g. ones added
// through the form) fall back to the letter placeholder on the card.

import cookingOilImg from '../assets/cooking-oil-5l.jpg';
import riceBagImg from '../assets/rice-bag-5kg.jpg';
import flourImg from '../assets/flour-5kg.jpg';
import sugarImg from '../assets/sugar-1kg.jpg';
import teaImg from '../assets/tea-500g.jpg';
import daalImg from '../assets/daal-1kg.jpg';
import soapImg from '../assets/soap.jpg';
import biscuitsImg from '../assets/biscuits.jpg';

const imageBySku = {
  'ST-001': cookingOilImg, // Cooking Oil 5L
  'ST-002': riceBagImg, // Rice Bag 5kg
  'ST-003': flourImg, // Wheat Flour 5kg
  'ST-004': sugarImg, // Sugar 1kg
  'ST-005': teaImg, // Tea 500g
  'ST-006': daalImg, // Daal 1kg
  'ST-007': soapImg, // Bath Soap
  'ST-008': biscuitsImg, // Biscuits Pack
};

// Returns the imported photo for a product, or null for the placeholder.
export function imageForProduct(product) {
  return imageBySku[product.sku] || null;
}

import { execFile } from 'node:child_process';
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';

const execFileAsync = promisify(execFile);
const curlExecutable = process.platform === 'win32' ? 'curl.exe' : 'curl';
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const productsDirectory = path.join(projectRoot, 'src', 'assets', 'images', 'products');
const dataDirectory = path.join(projectRoot, 'src', 'assets', 'data');
const placeholderPath = path.join(productsDirectory, 'placeholder.svg');

const categoryIdOverrides = new Map([
  ['Top des ventes', 'bestsellers'],
  ['Nos Salades', 'salads'],
  ['Plats', 'plats'],
  ['Boissons', 'drinks'],
  ['Nos Pizzas', 'pizzas'],
  ['Nos Tacos', 'tacos'],
  ['Nos Chawarmas', 'shawarma'],
  ['Sandwiches Pita', 'pita'],
  ['Nos Desserts', 'desserts'],
  ['Nos Jus', 'juices'],
]);

const categoryIcons = new Map([
  ['bestsellers', '★'],
  ['salads', '◉'],
  ['plats', '♨'],
  ['drinks', '◌'],
  ['pizzas', '◒'],
  ['tacos', '▰'],
  ['shawarma', '◈'],
  ['pita', '◐'],
  ['desserts', '✳'],
  ['juices', '◉'],
]);

function slugify(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[œŒ]/g, (letter) => (letter === 'Œ' ? 'OE' : 'oe'))
    .replace(/[æÆ]/g, (letter) => (letter === 'Æ' ? 'AE' : 'ae'))
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function attributes(node) {
  return Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
}

function nodeText(node) {
  if (node.nodeName === '#text') return node.value;
  return (node.childNodes ?? []).map(nodeText).join('');
}

function hasClass(node, fragment) {
  return (attributes(node).class ?? '').includes(fragment);
}

function descendants(node, predicate) {
  const found = [];
  function visit(current) {
    if (predicate(current)) found.push(current);
    for (const child of current.childNodes ?? []) visit(child);
  }
  visit(node);
  return found;
}

function firstDescendant(node, predicate) {
  return descendants(node, predicate)[0];
}

function categoryId(name) {
  return categoryIdOverrides.get(name) ?? slugify(name);
}

function categoryDefinition(name) {
  const id = categoryId(name);
  return { id, name, slug: slugify(name), icon: categoryIcons.get(id) ?? '' };
}

function normalizeProductName(name) {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
    .trim()
    .replace(/\s+/g, ' ');
}

function mergeCategoryOrder(categoryName, domProducts, payloadProducts) {
  const domNames = domProducts
    .filter((product) => product.category === categoryName)
    .map((product) => product.name);
  const payloadNames = payloadProducts
    .filter((product) => product.category === categoryName)
    .map((product) => product.name);
  const names = [...new Map(domNames.map((name) => [normalizeProductName(name), name])).values()];

  for (const name of payloadNames) {
    const key = normalizeProductName(name);
    if (names.some((existing) => normalizeProductName(existing) === key)) continue;

    const payloadIndex = payloadNames.indexOf(name);
    const nextName = payloadNames
      .slice(payloadIndex + 1)
      .find((candidate) =>
        names.some((existing) => normalizeProductName(existing) === normalizeProductName(candidate)),
      );
    if (nextName) {
      const nextIndex = names.findIndex(
        (existing) => normalizeProductName(existing) === normalizeProductName(nextName),
      );
      names.splice(nextIndex, 0, name);
      continue;
    }

    const previousName = payloadNames
      .slice(0, payloadIndex)
      .reverse()
      .find((candidate) =>
        names.some((existing) => normalizeProductName(existing) === normalizeProductName(candidate)),
      );
    if (previousName) {
      const previousIndex = names.findIndex(
        (existing) => normalizeProductName(existing) === normalizeProductName(previousName),
      );
      names.splice(previousIndex + 1, 0, name);
    } else {
      names.push(name);
    }
  }

  return names;
}

function imageKey(source) {
  if (!source) return '';
  let pathname = source.split(/[?#]/, 1)[0];
  try {
    pathname = new URL(source).pathname;
  } catch {
    pathname = source;
  }
  return path
    .basename(decodeURIComponent(pathname))
    .replace(/\.[^.]+$/, '')
    .toLocaleLowerCase('en');
}

function objectEnd(source, start) {
  let depth = 0;
  let quoted = false;
  let escaped = false;

  for (let index = start; index < source.length; index++) {
    const character = source[index];
    if (quoted) {
      if (escaped) escaped = false;
      else if (character === '\\') escaped = true;
      else if (character === '"') quoted = false;
    } else if (character === '"') quoted = true;
    else if (character === '{') depth++;
    else if (character === '}' && --depth === 0) return index + 1;
  }

  return -1;
}

function jsonStringEnd(source, start) {
  let escaped = false;
  for (let index = start + 1; index < source.length; index++) {
    if (escaped) escaped = false;
    else if (source[index] === '\\') escaped = true;
    else if (source[index] === '"') return index + 1;
  }
  return -1;
}

function extractPayloadRecords(tree) {
  let payload = '';
  for (const script of descendants(tree, (node) => node.tagName === 'script')) {
    const content = nodeText(script);
    const start = content.indexOf('push([1,');
    if (start >= 0 && content.includes('imageUrl')) {
      payload = JSON.parse(content.slice(start + 8, content.lastIndexOf('])')));
      break;
    }
  }

  if (!payload) return [];

  const productMarker = '"type":"PRODUCT_ROW","data":{';
  const listMarker = '"type":"LIST","data":{';
  const records = [];
  let cursor = 0;

  while ((cursor = payload.indexOf(productMarker, cursor)) >= 0) {
    const objectStart = cursor + productMarker.length - 1;
    const objectStop = objectEnd(payload, objectStart);
    if (objectStop < 0) throw new Error('Unterminated product record in Glovo HTML.');

    const record = JSON.parse(payload.slice(objectStart, objectStop));
    const sectionStart = payload.lastIndexOf(listMarker, cursor);
    const titleProperty = payload.indexOf('"title":', sectionStart);
    const titleStart = titleProperty + '"title":'.length;
    const titleStop = jsonStringEnd(payload, titleStart);
    const category = JSON.parse(payload.slice(titleStart, titleStop));

    records.push({ ...record, category });
    cursor = objectStop;
  }

  return records;
}

function parsePrice(value) {
  const match = value.replace(/\s/g, '').match(/\d+(?:[.,]\d+)?/);
  if (!match) return null;
  const price = Number(match[0].replace(',', '.'));
  return Number.isFinite(price) ? price : null;
}

function extractDomCatalog(tree) {
  const categories = [];
  const products = [];

  const sections = descendants(
    tree,
    (node) => node.tagName === 'div' && hasClass(node, 'List_list__') && attributes(node).id,
  );

  for (const section of sections) {
    const title = firstDescendant(section, (node) => hasClass(node, 'List_title__'));
    const sourceName = title ? nodeText(title).trim() : '';
    if (!sourceName) continue;

    categoryId(sourceName);
    if (!categories.some((category) => category.name === sourceName)) {
      categories.push(categoryDefinition(sourceName));
    }

    for (const row of descendants(section, (node) => hasClass(node, 'ItemRow_itemRowListItem'))) {
      const image = firstDescendant(row, (node) => node.tagName === 'img');
      const titleNode = firstDescendant(row, (node) => hasClass(node, 'ItemRow_titleContainer'));
      const priceNode = firstDescendant(row, (node) => hasClass(node, 'ItemRow_priceContainer'));
      const descriptionNode = firstDescendant(row, (node) => hasClass(node, 'ItemRow_description'));
      const productName = titleNode ? nodeText(titleNode).trim() : '';
      const price = priceNode ? parsePrice(nodeText(priceNode)) : null;

      if (!productName || price === null) {
        throw new Error(`Could not read the name or price in category "${sourceName}".`);
      }

      products.push({
        name: productName,
        description: descriptionNode ? nodeText(descriptionNode).trim() : '',
        price,
        category: sourceName,
        imageSource: image ? attributes(image).src ?? '' : '',
      });
    }
  }

  return { categories, products };
}

function isImage(buffer) {
  return (
    (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) ||
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ||
    (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') ||
    buffer.toString('ascii', 4, 12).includes('ftyp')
  );
}

async function getImageBuffer(source, localImagesDirectory, imageCache) {
  const key = source.startsWith('http') ? `url:${source}` : `file:${source}`;
  if (imageCache.has(key)) return imageCache.get(key);

  const promise = (async () => {
    if (source.startsWith('http')) {
      const url = new URL(source);
      if (url.protocol !== 'https:' || url.hostname !== 'glovo.dhmedia.io') {
        throw new Error('Only HTTPS images from glovo.dhmedia.io are accepted.');
      }
      const { stdout } = await execFileAsync(
        curlExecutable,
        ['--fail', '--location', '--silent', '--show-error', '--max-time', '20', source],
        { encoding: 'buffer', maxBuffer: 15 * 1024 * 1024 },
      );
      const buffer = Buffer.from(stdout);
      if (!isImage(buffer)) throw new Error('The image URL did not return valid image data.');
      return { buffer, kind: 'remote' };
    }

    const filename = path.basename(source.split(/[?#]/, 1)[0]);
    const localPath = path.join(localImagesDirectory, filename);
    const buffer = await readFile(localPath);
    if (!isImage(buffer)) throw new Error(`Saved image "${filename}" is not a supported image.`);
    return { buffer, kind: 'local' };
  })();

  imageCache.set(key, promise);
  return promise;
}

async function writeImage(
  product,
  uploadedImagePath,
  localSource,
  remoteSource,
  localImagesDirectory,
  imageCache,
) {
  const destination = path.join(productsDirectory, `${product.slug}.jpg`);
  if (uploadedImagePath) {
    try {
      const uploadedImage = await readFile(uploadedImagePath);
      if (!isImage(uploadedImage)) throw new Error('The uploaded file is not a supported image.');
      await writeFile(destination, uploadedImage);
      return {
        image: `assets/images/products/${product.slug}.jpg`,
        reused: false,
        kind: 'uploaded',
      };
    } catch (error) {
      product.uploadedImageError = error.message;
    }
  }

  try {
    const existing = await readFile(destination);
    if (isImage(existing)) return { image: `assets/images/products/${product.slug}.jpg`, reused: true };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  const candidates = [];
  if (localSource && !localSource.startsWith('http')) candidates.push(localSource);
  if (remoteSource && !candidates.includes(remoteSource)) candidates.push(remoteSource);
  if (localSource?.startsWith('http') && !candidates.includes(localSource)) candidates.push(localSource);
  let lastError;

  for (const source of candidates) {
    try {
      const result = await getImageBuffer(source, localImagesDirectory, imageCache);
      await writeFile(destination, result.buffer);
      return {
        image: `assets/images/products/${product.slug}.jpg`,
        reused: false,
        kind: result.kind,
      };
    } catch (error) {
      lastError = error;
    }
  }

  return {
    image: 'assets/images/products/placeholder.svg',
    reused: false,
    error:
      lastError?.message ??
      product.uploadedImageError ??
      'No image URL or saved image was available.',
  };
}

async function scanUploadedImages() {
  const rootFiles = (await readdir(projectRoot, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && /\.jpe?g$/i.test(entry.name))
    .sort((first, second) => first.name.localeCompare(second.name));
  const images = new Map();

  for (const file of rootFiles) {
    const slug = slugify(path.parse(file.name).name);
    if (slug && !images.has(slug)) images.set(slug, path.join(projectRoot, file.name));
  }

  return images;
}

async function importMenu(inputPath) {
  const sourceHtml = await readFile(inputPath, 'utf8');
  const tree = parse(sourceHtml);
  const { categories, products: domProducts } = extractDomCatalog(tree);
  const payloadRecords = extractPayloadRecords(tree);

  if (categories.length === 0 || (domProducts.length === 0 && payloadRecords.length === 0)) {
    throw new Error('No ROSTO menu data was found in the supplied HTML file.');
  }

  const remoteImagesByKey = new Map();
  const remoteImagesByName = new Map();
  const bestSellerRanks = new Map();
  const payloadProducts = [];
  const topSellerRecords = [];

  for (const record of payloadRecords) {
    if (record.imageUrl) {
      remoteImagesByKey.set(imageKey(record.imageUrl), record.imageUrl);
      if (!remoteImagesByName.has(record.name)) remoteImagesByName.set(record.name, record.imageUrl);
    }

    if (categoryId(record.category) === 'bestsellers') {
      bestSellerRanks.set(slugify(record.name), bestSellerRanks.size + 1);
      topSellerRecords.push(record);
      continue;
    }

    payloadProducts.push({
      name: record.name,
      description: record.description ?? '',
      price: record.price,
      category: record.category,
      imageSource: record.imageUrl ?? '',
    });
  }

  const productBySlug = new Map();
  let duplicateProductsSkipped = 0;

  function addProduct(candidate) {
    const baseSlug = slugify(candidate.name);
    if (!baseSlug) throw new Error(`Product "${candidate.name}" produced an empty slug.`);

    const normalizedName = normalizeProductName(candidate.name);
    const existing = [...productBySlug.values()].find(
      (product) => normalizeProductName(product.name) === normalizedName,
    );
    if (existing) {
      duplicateProductsSkipped++;
      if (!existing.imageSource && candidate.imageSource) existing.imageSource = candidate.imageSource;
      if (!existing.description && candidate.description) existing.description = candidate.description;
      if (existing.price === 0 && candidate.price > 0) existing.price = candidate.price;
      return;
    }

    let slug = baseSlug;
    let suffix = 2;
    while (productBySlug.has(slug)) slug = `${baseSlug}-${suffix++}`;

    const imageKeyForCandidate = imageKey(candidate.imageSource);
    productBySlug.set(slug, {
      name: candidate.name,
      slug,
      description: candidate.description,
      price: candidate.price,
      category: candidate.category,
      imageSource: candidate.imageSource,
      remoteImage: remoteImagesByKey.get(imageKeyForCandidate) ?? remoteImagesByName.get(candidate.name) ?? '',
      bestSellerRank: bestSellerRanks.get(baseSlug),
    });
  }

  for (const product of domProducts) addProduct(product);
  for (const product of payloadProducts) addProduct(product);

  for (const record of payloadRecords.filter(
    (candidate) => categoryId(candidate.category) === 'bestsellers',
  )) {
    const product = [...productBySlug.values()].find(
      (candidate) => normalizeProductName(candidate.name) === normalizeProductName(record.name),
    );
    if (product) {
      duplicateProductsSkipped++;
      product.bestSellerRank = bestSellerRanks.get(product.slug);
    } else {
      duplicateProductsSkipped++;
    }
  }

  const topCategoryName = topSellerRecords[0]?.category;
  const categoriesOutput = [
    ...(topCategoryName ? [categoryDefinition(topCategoryName)] : []),
    ...categories.filter((category) => category.id !== 'bestsellers'),
  ];
  const categoryProductNames = new Map(
    categoriesOutput.map((category) => [
      category.name,
      category.id === 'bestsellers'
        ? topSellerRecords.map((record) => record.name)
        : mergeCategoryOrder(category.name, domProducts, payloadProducts),
    ]),
  );
  const orderedProducts = [];
  for (const category of categoriesOutput) {
    if (category.id === 'bestsellers') continue;
    for (const name of categoryProductNames.get(category.name) ?? []) {
      const product = [...productBySlug.values()].find(
        (candidate) => normalizeProductName(candidate.name) === normalizeProductName(name),
      );
      if (!product) {
        throw new Error(`Product "${name}" from "${category.name}" was not added to the catalog.`);
      }
      orderedProducts.push(product);
    }
  }

  await mkdir(productsDirectory, { recursive: true });
  await mkdir(dataDirectory, { recursive: true });
  try {
    await stat(placeholderPath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await writeFile(
      placeholderPath,
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><rect width="640" height="480" fill="#171717"/><circle cx="320" cy="240" r="118" fill="none" stroke="#f05000" stroke-width="12"/><path d="M239 257h162l-18 50H257zm26-20 14-50h82l14 50m-110-72h110" fill="none" stroke="#f0d7b7" stroke-linecap="round" stroke-linejoin="round" stroke-width="12"/></svg>',
      'utf8',
    );
  }

  const htmlDirectory = path.dirname(inputPath);
  const htmlBasename = path.basename(inputPath).replace(/\.html?$/i, '');
  const localImagesDirectory = path.join(htmlDirectory, `${htmlBasename}_files`);
  const availableLocalImages = new Set(
    await readdir(localImagesDirectory).catch((error) => {
      if (error.code === 'ENOENT') return [];
      throw error;
    }),
  );
  const localImageCache = new Map();
  const imageCache = new Map();
  const imageMapping = [];
  const failedImages = [];
  const uploadedImages = await scanUploadedImages();
  let uploadedRootCopies = 0;
  let remoteDownloads = 0;
  let localCopies = 0;
  let reusedImages = 0;

  const products = orderedProducts;

  for (const product of products) {
    const uploadedImagePath = uploadedImages.get(product.slug) ?? '';
    let localSource = product.imageSource;
    if (localSource && !localSource.startsWith('http')) {
      const filename = path.basename(localSource.split(/[?#]/, 1)[0]);
      localSource = availableLocalImages.has(filename) ? filename : '';
    } else {
      localSource = '';
    }

    const remoteSource =
      product.remoteImage ||
      (product.imageSource.startsWith('http') ? product.imageSource : '');
    const result = await writeImage(
      product,
      uploadedImagePath,
      localSource,
      remoteSource,
      localImagesDirectory,
      imageCache,
    );
    product.image = result.image;
    if (result.reused) reusedImages++;
    else if (result.kind === 'uploaded') uploadedRootCopies++;
    else if (result.kind === 'remote') remoteDownloads++;
    else if (result.kind === 'local') localCopies++;
    else
      failedImages.push({
      productName: product.name,
      source: remoteSource || localSource,
      error: result.error,
    });

    imageMapping.push({
      productName: product.name,
      slug: product.slug,
      imagePath: product.image,
    });
  }

  const menu = {
    categories: categoriesOutput,
    products: products.map((product) => ({
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: product.price,
      category: product.category,
      image: product.image,
      ...(product.bestSellerRank ? { bestSeller: true, bestSellerRank: product.bestSellerRank } : {}),
    })),
  };
  const report = {
    totalProductsFound: products.length,
    imagesDownloaded: products.length - failedImages.length,
    newlyDownloadedThisRun: remoteDownloads + localCopies + uploadedRootCopies,
    remoteDownloads,
    localImageCopies: localCopies,
    uploadedRootImagesCopied: uploadedRootCopies,
    existingImagesReused: reusedImages,
    duplicateProductsSkipped,
    failedImageDownloads: failedImages.length,
    failures: failedImages,
  };
  const comparisonReport = {
    source: path.basename(inputPath),
    sourceCategoryCount: categoriesOutput.length,
    appCategoryCount: menu.categories.length,
    categories: categoriesOutput.map((category) => {
      const sourceNames = categoryProductNames.get(category.name) ?? [];
      const appNames =
        category.id === 'bestsellers'
          ? products
              .filter((product) => product.bestSellerRank)
              .sort((first, second) => first.bestSellerRank - second.bestSellerRank)
              .map((product) => product.name)
          : products
              .filter((product) => product.category === category.name)
              .map((product) => product.name);
      return {
        category: category.name,
        glovoProductCount: sourceNames.length,
        appProductCount: appNames.length,
        missingProducts: sourceNames.filter((name) => !appNames.includes(name)),
        unexpectedProducts: appNames.filter((name) => !sourceNames.includes(name)),
        productOrderMatches: sourceNames.length === appNames.length &&
          sourceNames.every((name, index) => name === appNames[index]),
      };
    }),
  };
  comparisonReport.sourceCategoryOrder = categoriesOutput.map((category) => category.name);
  comparisonReport.appCategoryOrder = menu.categories.map((category) => category.name);
  comparisonReport.allCategoriesMatch =
    comparisonReport.sourceCategoryCount === comparisonReport.appCategoryCount &&
    comparisonReport.sourceCategoryOrder.every(
      (name, index) => name === comparisonReport.appCategoryOrder[index],
    );
  comparisonReport.allProductsMatch = comparisonReport.categories.every(
    (category) =>
      category.glovoProductCount === category.appProductCount &&
      category.missingProducts.length === 0 &&
      category.unexpectedProducts.length === 0 &&
      category.productOrderMatches,
  );

  await writeFile(path.join(dataDirectory, 'menu.json'), `${JSON.stringify(menu, null, 2)}\n`);
  await writeFile(path.join(dataDirectory, 'image-mapping.json'), `${JSON.stringify(imageMapping, null, 2)}\n`);
  await writeFile(path.join(dataDirectory, 'menu-import-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  await writeFile(
    path.join(dataDirectory, 'menu-comparison-report.json'),
    `${JSON.stringify(comparisonReport, null, 2)}\n`,
  );

  return { ...report, comparisonReport };
}

const inputArgument = process.argv[2];
if (!inputArgument) {
  console.error('Usage: npm run import:menu -- <path-to-glovo-menu.html>');
  process.exitCode = 1;
} else {
  const inputPath = path.resolve(inputArgument);
  try {
    const report = await importMenu(inputPath);
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    console.error(`Menu import failed: ${error.message}`);
    process.exitCode = 1;
  }
}

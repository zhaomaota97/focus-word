// Generated from the reverse-engineered course.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface CourseControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountCourseController(root: HTMLElement, controllerOptions: CourseControllerOptions): () => void {
  const environment = createLegacyEnvironment(root, controllerOptions);
  const document = environment.document;
  const window = environment.window;
  const location = environment.location;
  const ShanbayApi = createLegacyShanbayApi({
    queryClient: controllerOptions.queryClient,
    onSource(source, detail) {
      document.documentElement.dataset.shanbayDataSource = source;
      globalThis.window.dispatchEvent(new CustomEvent('shanbei:data-source', { detail: { source, ...detail } }));
    },
  });

  let lineFrame = 0;
  let tabResizeObserver = null;
  let destroyed = false;
  let tabDrag = null;
  let suppressTabClick = false;
  let pokedexBookId = '';

  (() => {
    const refs = {
      course: document.querySelector('.course'),
      content: document.querySelector('.course-tab-content-container'),
      tabList: document.querySelector('.adm-tabs-tab-list'),
      refresh: document.querySelector('.refresh_1guEp'),
      vipBackground: document.querySelector('.vip-page-bg'),
    };
    const TAB_TYPE = { FEAT: 1, NORMAL: 2 };
    const LAYOUT = { FEAT_LAYOUT1: 1, FEAT_LAYOUT3: 2, FEAT_LAYOUT2: 3, FEAT_LAYOUT4: 4 };
    const TAG = { NONE: 1, SPECIAL_OFFER: 2, HOT: 3 };
    const GROUP_ICONS = {
      form: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_word_test_new.webp',
      grammar: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_learning_profile_bar.webp',
      morph: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_notes_my_favorite_book_cover.webp',
      frequency: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_data.webp',
      domain: '/apk-resources/res/drawable-xxhdpi/biz_words_book_icon_plan_title_circle.webp',
      scene: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_favorites_new.webp',
      emotion: '/apk-resources/res/drawable-xxhdpi/biz_words_checkin_goto.webp',
      register: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_learn_setting.png',
      logic: '/apk-resources/res/drawable-xxhdpi/biz_words_book_setting_seed.webp',
      application: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_home_more.png',
    };
    const VIP_TAB = {
      id: 'vip',
      name: '大会员',
      cornerPicUrl: '',
      isFeat: false,
      nextUrl: null,
      loading: false,
      blocks: [],
      vipPartitions: null,
    };
    let tabs = [];
    let currentTabIndex = 0;
    let personalizedRecommendation = false;
    let refreshVisible = false;
    let lastScrollY = Number(window.pageYOffset) || 0;

    function el(tagName, className, text) {
      const node = document.createElement(tagName);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    function mapItem(item) {
      return {
        id: item.id,
        img: item.az_pic_url || item.image_url || '',
        title: item.title || '',
        desc: item.description || '',
        maxCoins: Number(item.max_coins || 0),
        url: item.next_url || item.url || '',
        originPrice: item.origin_price === null || item.origin_price === undefined ? null : Number(item.origin_price),
        price: Number(item.price || 0),
        tag: Number(item.tag || TAG.NONE),
        department: item.department,
        extra_tags: item.extra_tags || [],
        service_content: item.service_content,
      };
    }

    function mapPokedexCategory(category) {
      const wordCount = Number(category.word_count || 0).toLocaleString('zh-CN');
      return {
        id: String(category.id),
        categoryId: Number(category.id),
        img: GROUP_ICONS[category.group_key] || GROUP_ICONS.domain,
        title: category.name,
        desc: category.definition,
        maxCoins: 0,
        url: '',
        originPrice: null,
        price: 0,
        tag: TAG.NONE,
        department: category.code,
        extra_tags: [],
        service_content: null,
        metaLabel: `${wordCount} \u4e2a\u5355\u8bcd`,
      };
    }

    function mapBlocks(objects, isNoPicLayout = false) {
      return (objects || []).map((object) => {
        const partition = object.partition || {
          id: object.id || '',
          title: object.title || '',
          icon_url: object.icon_name || '',
          typesetting: object.style,
        };
        const sourceItems = object.azs || object.advertisements || [];
        let layout = Number(partition.typesetting || LAYOUT.FEAT_LAYOUT1);
        if (isNoPicLayout && layout === LAYOUT.FEAT_LAYOUT3) layout = LAYOUT.FEAT_LAYOUT4;
        return {
          desc: {
            id: partition.id || '',
            icon: partition.icon_url || '',
            name: partition.title || '未知',
            layout,
          },
          items: sourceItems.map(mapItem),
        };
      });
    }

    function makeTag(type) {
      if (type !== TAG.HOT && type !== TAG.SPECIAL_OFFER) return null;
      return el('span', 'tag_1qVzS', type === TAG.HOT ? 'HOT' : '特价');
    }

    function makePrice(item) {
      if (item.metaLabel) return el('span', 'price_3mHWG free_1z5Kk', item.metaLabel);
      const now = Number(item.price || 0);
      const origin = item.originPrice === null || item.originPrice === undefined ? null : Number(item.originPrice);
      const maxCoins = Number(item.maxCoins || 0);
      if (now === 0) return el('span', 'price_3mHWG free_1z5Kk', '免费');
      if (maxCoins >= now) return el('span', 'price_3mHWG onlyCoins_1EbLS', `${maxCoins}贝壳`);
      const price = el('span', 'price_3mHWG noFree_IGUS1');
      price.append(el('span', '', `¥${now / 100}`));
      if (origin && origin !== now) price.append(el('span', 'origin_2sXRO', `¥${origin / 100}`));
      return price;
    }

    function makeCoinHint(item, withMargin = false) {
      const now = Number(item.price || 0);
      const maxCoins = Number(item.maxCoins || 0);
      if (!maxCoins || maxCoins >= now) return null;
      const hint = el('span', 'maxCoins_3VKUC', `贝壳抵用¥${maxCoins / 100}`);
      if (withMargin) hint.style.marginLeft = '10px';
      return hint;
    }

    function navigateItem(item) {
      if (item.categoryId) {
        void openCategoryWords(item);
        return;
      }
      if (item.url) controllerOptions.navigateLegacy(item.url);
    }

    function makeItemNode(item, blockId, className, onClick) {
      const node = el('div', className);
      node.dataset.courseId = item.id || '';
      node.dataset.blockId = blockId || '';
      node.addEventListener('click', (event) => {
        event.preventDefault();
        onClick(item);
      });
      return node;
    }

    function makeCover(item) {
      const cover = el('div', 'cover_2xI5l');
      const tag = makeTag(item.tag);
      if (tag) cover.append(tag);
      if (item.img) {
        const image = el('img');
        image.src = item.img;
        image.alt = '';
        image.draggable = false;
        cover.append(image);
      }
      return cover;
    }

    function makePriceLine(item, withCoinMargin) {
      const price = el('div', 'price_5T2xD');
      price.append(makePrice(item));
      const hint = makeCoinHint(item, withCoinMargin);
      if (hint) price.append(hint);
      return price;
    }

    function renderLayout1(items, blockId, onItemClick) {
      const wrapper = el('div', 'layout1ItemsWrapper_3RMCO');
      items.forEach((item) => {
        const card = makeItemNode(item, blockId, 'item_3nZPe', onItemClick);
        card.append(
          makeCover(item),
          el('p', 'name_6s3px', item.title),
          makePriceLine(item, false),
        );
        wrapper.append(card);
      });
      return wrapper;
    }

    function renderLayout2(items, blockId, onItemClick) {
      const wrapper = el('div', 'layout2ItemsWrapper_13bWG');
      const single = items.length === 1;
      items.forEach((item) => {
        const card = makeItemNode(item, blockId, single ? 'item_3nZPe cover_2xI5l' : 'item_3nZPe', onItemClick);
        const tag = makeTag(item.tag);
        if (tag) card.append(tag);
        if (item.img) {
          const image = el('img');
          image.src = item.img;
          image.alt = '';
          image.draggable = false;
          card.append(image);
        }
        wrapper.append(card);
      });
      return wrapper;
    }

    function renderLayout3(items, blockId, onItemClick) {
      const wrapper = el('div', 'layout3ItemsWrapper_6nViX');
      items.forEach((item) => {
        const row = makeItemNode(item, blockId, 'item_3nZPe', onItemClick);
        const right = el('div', 'rightContent_1Dpzr');
        const copy = el('div');
        copy.append(el('p', 'name_6s3px', item.title), el('p', 'desc_1h3_V', item.desc));
        right.append(copy, makePriceLine(item, true));
        row.append(makeCover(item), right);
        wrapper.append(row);
      });
      return wrapper;
    }

    function renderLayout4(items, blockId, onItemClick) {
      const wrapper = el('div', 'layout4ItemsWrapper_1DH5w');
      items.forEach((item) => {
        const card = makeItemNode(item, blockId, 'item_3nZPe', onItemClick);
        const copy = el('div');
        copy.append(el('p', 'name_6s3px', item.title));
        if (item.desc) {
          copy.append(el('p', 'desc_1h3_V', item.desc));
          if (!item.extra_tags.length) copy.append(el('div', 'descSpace_1SQaE'));
        }
        if (item.extra_tags.length) {
          const tags = el('div', 'tagsWrapper_BoNoe');
          item.extra_tags.forEach((tag) => tags.append(el('span', 'tag_2UdQ8', tag)));
          copy.append(tags);
        }
        card.append(copy, makePriceLine(item, true));
        wrapper.append(card);
      });
      wrapper.append(el('div', 'space_uTXoW'));
      return wrapper;
    }

    function makeFeaturedSection(block, last, extra) {
      const section = el('div', `layout_cAuDY${last ? ' last_14z-y' : ''}`);
      const content = el('div', 'content_23Tbd');
      const header = el('div', 'header_24SNO');
      const title = el('div', 'title_tLiYv');
      if (block.desc.icon) {
        const icon = el('img');
        icon.src = block.desc.icon;
        title.append(icon);
      }
      title.append(el('span', '', block.desc.name));
      header.append(title, el('span', 'headerRight_1jt-8', extra || ''));
      content.append(header);
      section.append(content);
      return { section, content };
    }

    function renderFeatured(tab, container) {
      const root = el('main', 'root_1ZV1m');
      if (tabs[0] === tab) root.id = 'courseCards';
      const list = el('div', 'featList_3QpM8');
      const onItemClick = (item) => navigateItem(item);
      tab.blocks.forEach((block, index) => {
        if (!(block.items || []).length) return;
        const last = index === tab.blocks.length - 1;
        const { section, content } = makeFeaturedSection(block, last, index === 0 && personalizedRecommendation ? '个性化推荐' : '');
        switch (block.desc.layout) {
          case LAYOUT.FEAT_LAYOUT1:
            content.append(renderLayout1(block.items, block.desc.id, onItemClick));
            break;
          case LAYOUT.FEAT_LAYOUT3:
            content.append(renderLayout3(block.items, block.desc.id, onItemClick));
            break;
          case LAYOUT.FEAT_LAYOUT2:
            content.append(renderLayout2(block.items, block.desc.id, onItemClick));
            break;
          case LAYOUT.FEAT_LAYOUT4:
            content.append(renderLayout4(block.items, block.desc.id, onItemClick));
            break;
          default:
            return;
        }
        list.append(section);
        if (!last) {
          const spacer = el('div');
          spacer.style.backgroundColor = 'var(--color-f2f3f6)';
          spacer.style.height = '6px';
          list.append(spacer);
        }
      });
      root.append(list);
      container.append(root);
    }

    async function openCategoryWords(categoryItem) {
      const tab = tabs[currentTabIndex];
      if (!tab?.content) return;
      tab.content.replaceChildren(makeSkeleton());
      try {
        const payload = await ShanbayApi.get(`/pokedex/categories/${categoryItem.categoryId}/words`, { page: 1, ipp: 60, book_id: pokedexBookId });
        const grid = el('div', 'book-grid');
        grid.append(makePokedexBookCard({
          id: `back-${categoryItem.categoryId}`,
          img: GROUP_ICONS[tab.id] || GROUP_ICONS.domain,
          title: '\u8fd4\u56de\u56fe\u9274',
          metaLabel: categoryItem.title,
        }, categoryItem.id, () => renderTabContent(tab)));
        (payload.words || []).forEach((word) => {
          const definition = word.definition_cn || (word.pos || []).join(' ');
          grid.append(makePokedexBookCard({
            id: word.vocabulary_id,
            img: GROUP_ICONS[tab.id] || GROUP_ICONS.domain,
            title: word.word,
            metaLabel: definition || word.ipa_uk || word.ipa_us || '',
          }, categoryItem.id, () => {}));
        });
        tab.content.replaceChildren(grid);
      } catch (error) {
        const grid = el('div', 'book-grid');
        grid.append(makePokedexBookCard({
          id: `back-${categoryItem.categoryId}`,
          img: GROUP_ICONS[tab.id] || GROUP_ICONS.domain,
          title: '\u8fd4\u56de\u56fe\u9274',
          metaLabel: categoryItem.title,
        }, categoryItem.id, () => renderTabContent(tab)));
        tab.content.replaceChildren(grid);
        refs.content.dataset.courseError = error?.message || String(error);
      }
    }

    function makeSkeleton() {
      const root = el('div', 'normalItemListWrapper_26tMl');
      const list = el('div', 'normalItemList_26S1P');
      for (let index = 0; index < 5; index += 1) {
        const item = el('div', 'normalItem_1XBU3');
        item.append(el('div', 'cover_2gJYc'), el('div', 'title_2_TVs'), el('div', 'price_Sw9n2'));
        list.append(item);
      }
      root.append(list);
      return root;
    }

    function makePokedexBookCard(item, blockId, onClick) {
      const card = el('div', 'store-book');
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.dataset.courseId = item.id || '';
      card.dataset.blockId = blockId || '';
      if (item.categoryId) card.dataset.categoryId = String(item.categoryId);
      const cover = el('div', 'store-cover');
      if (item.img) {
        const image = el('img');
        image.src = item.img;
        image.alt = '';
        image.draggable = false;
        cover.append(image);
      }
      const info = el('span', 'book-cover-info');
      info.append(el('b', '', item.metaLabel || ''));
      cover.append(info);
      card.append(cover, el('strong', '', item.title || ''));
      const activate = () => onClick(item);
      card.addEventListener('click', activate);
      card.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          activate();
        }
      });
      return card;
    }

    function renderPokedex(tab, container) {
      const grid = el('div', 'book-grid');
      tab.blocks.forEach((block) => {
        block.items.forEach((item) => {
          grid.append(makePokedexBookCard(item, block.desc.id, (value) => navigateItem(value)));
        });
      });
      container.append(grid);
    }

    function renderNormal(tab, container) {
      const root = el('div', 'normalList_1N_IJ');
      if (tab.loading) {
        root.append(makeSkeleton());
      } else {
        const wrapper = el('div', 'itemsWrapper_1nvhy');
        const onItemClick = (item) => navigateItem(item);
        tab.blocks.forEach((block) => {
          block.items.forEach((item) => {
            const card = makeItemNode(item, block.desc.id, 'item_2hV0c', onItemClick);
            const price = el('div', 'price_sFLqT');
            price.append(makePrice(item));
            const hint = makeCoinHint(item, false);
            if (hint) price.append(hint);
            card.append(makeCoverForNormal(item), el('p', 'name_2A7ar', item.title), price);
            wrapper.append(card);
          });
        });
        root.append(wrapper);
      }
      container.append(root);
    }

    function makeCoverForNormal(item) {
      const cover = el('div', 'cover_dFik_');
      const tag = makeTag(item.tag);
      if (tag) cover.append(tag);
      if (item.img) {
        const image = el('img');
        image.src = item.img;
        image.alt = '';
        image.draggable = false;
        cover.append(image);
      }
      return cover;
    }

    function vipItem(item) {
      const amount = (value) => (Number(value) / 100).toLocaleString('zh-CN', { maximumFractionDigits: 2 });
      return {
        raw: item,
        id: item.id,
        title: item.title,
        displayTitle: item.title,
        description: item.description || undefined,
        image: item.image_url,
        darkImage: item.image_url,
        displayPrice: item.price ? `¥${amount(item.price)}` : undefined,
        displayOriginPrice: item.origin_price ? `¥${amount(item.origin_price)}` : undefined,
        coinHint: item.max_coins ? `贝壳抵用¥${amount(item.max_coins)}` : undefined,
        url: item.url,
      };
    }

    function vipHeading(partition) {
      const heading = el('h2', 'sectionTitle_1-kj3');
      if (partition.icon_name) {
        const icon = el('img', 'sectionIcon_B3wKJ');
        icon.src = partition.icon_name;
        icon.alt = '';
        heading.append(icon);
      }
      heading.append(el('span', '', partition.title));
      return heading;
    }

    function vipClick(entry) {
      return () => {
        if (entry.url) controllerOptions.navigateLegacy(entry.url);
      };
    }

    function vipPrice(entry) {
      const price = el('span', 'coursePrice_2SW6k');
      if (entry.displayPrice) price.append(el('span', '', entry.displayPrice));
      if (entry.displayOriginPrice) price.append(el('span', 'originPrice_27-Qw', entry.displayOriginPrice));
      if (entry.coinHint) price.append(el('span', 'coinHint_zisp0', entry.coinHint));
      return price;
    }

    function renderVipStyleA(partition, items) {
      const section = el('section', 'section_1y6Aq');
      section.append(vipHeading(partition));
      const rows = el('div', 'courseRows_1WSET');
      items.forEach((entry) => {
        const rowWrap = el('div', 'courseRowWrapper_3lwpo');
        const button = el('button', 'courseRow_1bGGQ');
        button.type = 'button';
        button.addEventListener('click', vipClick(entry));
        if (entry.image) {
          const image = el('img', 'courseCover_3p763');
          image.src = entry.image;
          image.alt = '';
          image.draggable = false;
          button.append(image);
        } else {
          const placeholder = el('span', 'courseCover_3p763');
          placeholder.setAttribute('aria-hidden', 'true');
          button.append(placeholder);
        }
        const info = el('span', 'courseInfo_uk5gb');
        info.append(
          el('span', 'courseTitle_3_bpq', entry.displayTitle),
          el('span', 'courseDescription_1IJar', entry.description),
          vipPrice(entry),
        );
        button.append(info);
        rowWrap.append(button);
        rows.append(rowWrap);
      });
      section.append(rows);
      return section;
    }

    function renderVipStyleB(partition, items) {
      const section = el('section', 'section_1y6Aq');
      section.append(vipHeading(partition));
      const viewport = el('div', 'carouselViewport_2ZKyp');
      const swiper = el('div', 'swiper');
      const wrapper = el('div', 'swiper-wrapper');
      items.forEach((entry) => {
        const slide = el('div', 'swiper-slide bannerSlide_EcKXk');
        const button = el('button', 'imageButton_31dJZ');
        button.type = 'button';
        button.addEventListener('click', vipClick(entry));
        const image = el('img', 'bannerImage_318m_');
        image.src = entry.image;
        image.alt = entry.displayTitle;
        image.draggable = false;
        button.append(image);
        slide.append(button);
        wrapper.append(slide);
      });
      swiper.append(wrapper);
      viewport.append(swiper);
      section.append(viewport);
      return section;
    }

    function renderVipStyleC(partition, items) {
      const section = el('section', 'section_1y6Aq');
      section.append(vipHeading(partition));
      const scroller = el('div', 'toolScroller_2Bx6x');
      items.forEach((entry) => {
        const card = el('div', 'toolCard_1jAya');
        const button = el('button', 'imageButton_31dJZ');
        button.type = 'button';
        button.addEventListener('click', vipClick(entry));
        const light = el('img', 'toolImageLight_tVu2h');
        light.src = entry.image;
        light.alt = entry.displayTitle;
        light.draggable = false;
        const dark = el('img', 'toolImageDark_dULFe');
        dark.src = entry.darkImage;
        dark.alt = entry.displayTitle;
        dark.draggable = false;
        button.append(light, dark);
        card.append(button);
        scroller.append(card);
      });
      section.append(scroller);
      return section;
    }

    function renderVipStyleD(partition, items) {
      const section = el('section', 'section_1y6Aq');
      section.append(vipHeading(partition));
      const memberships = el('div', 'memberships_3eE5g');
      items.forEach((entry) => {
        const card = el('div', 'membershipCard_3dHla');
        const button = el('button', 'imageButton_31dJZ');
        button.type = 'button';
        button.addEventListener('click', vipClick(entry));
        const image = el('img', 'membershipImage_3P95t');
        image.src = entry.image;
        image.alt = '';
        image.draggable = false;
        const info = el('span', 'membershipInfo_IuS9f');
        const price = el('span', 'membershipPrice_2oj0G');
        if (entry.displayPrice) price.append(el('span', '', entry.displayPrice));
        if (entry.displayOriginPrice) price.append(el('span', 'originPrice_27-Qw', entry.displayOriginPrice));
        if (entry.coinHint) price.append(el('span', 'coinHint_zisp0', entry.coinHint));
        info.append(el('span', '', entry.displayTitle), price);
        button.append(image, info);
        card.append(button);
        memberships.append(card);
      });
      section.append(memberships);
      return section;
    }

    function renderVip(tab, container) {
      const root = el('main', 'root_1ZV1m');
      (tab.vipPartitions || []).forEach((partition) => {
        const items = (partition.advertisements || []).map(vipItem);
        if (!items.length) return;
        let section = null;
        switch (partition.style) {
          case 'A':
            section = renderVipStyleA(partition, items);
            break;
          case 'B':
            section = renderVipStyleB(partition, items);
            break;
          case 'C':
            section = renderVipStyleC(partition, items);
            break;
          case 'D':
            section = renderVipStyleD(partition, items);
            break;
          default:
            break;
        }
        if (section) root.append(section);
      });
      container.append(root);
    }

    function renderTabContent(tab) {
      if (!tab.content) return;
      tab.content.replaceChildren();
      if (tab.nextUrl) {
        tab.content.append(el('i'));
        return;
      }
      if (tab.id === 'vip') {
        renderVip(tab, tab.content);
        return;
      }
      if (tab.pokedex) {
        renderPokedex(tab, tab.content);
        return;
      }
      if (tab.isFeat) {
        renderFeatured(tab, tab.content);
        return;
      }
      renderNormal(tab, tab.content);
    }

    function renderTabContents() {
      refs.content.replaceChildren();
      tabs.forEach((tab, index) => {
        const content = el('div');
        content.style.display = index === currentTabIndex ? 'block' : 'none';
        content.dataset.tabContent = tab.id || '';
        tab.content = content;
        refs.content.append(content);
        renderTabContent(tab);
      });
    }

    function makeFeatureImage() {
      const picture = el('picture');
      picture.style.fontSize = '0';
      picture.style.lineHeight = '0';
      const image = el('img');
      image.src = '/webview-assets/65a1f826896dd76b0039.png';
      image.addEventListener('load', updateActiveLine, { once: true });
      picture.append(image);
      return picture;
    }

    function renderTabs() {
      const line = el('div', 'adm-tabs-tab-line');
      line.style.width = 'var(--fixed-active-line-width, 30px)';
      const nodes = [line];
      tabs.forEach((tab, index) => {
        const wrapper = el('div', `adm-tabs-tab-wrapper adm-tabs-tab-wrapper-stretch${tab.isFeat ? ' feat' : ''}`);
        const item = el('div', 'adm-tabs-tab');
        item.setAttribute('role', 'tab');
        item.dataset.tabId = tab.id || '';
        item.dataset.tabIndex = String(index);
        if (tab.nextUrl) item.dataset.nextUrl = tab.nextUrl;
        const title = el('span', `bay-tab${tab.isFeat ? ' feat' : ''}`);
        if (tab.isFeat) {
          const feature = el('span', 'bay-tab bay-tab-feat relative top-[2px]');
          feature.append(makeFeatureImage());
          title.append(feature);
        } else {
          const label = el('span', 'bay-tab bay-tab-normal');
          label.append(el('span', '', tab.name));
          if (tab.cornerPicUrl) {
            const badge = el('img', 'bay-tab-badge');
            badge.src = tab.cornerPicUrl;
            label.append(badge);
          }
          title.append(label);
        }
        title.addEventListener('click', (event) => {
          if (!tab.nextUrl) return;
          event.stopPropagation();
          controllerOptions.navigateLegacy(tab.nextUrl);
        });
        item.addEventListener('click', (event) => {
          event.preventDefault();
          if (tab.nextUrl) {
            controllerOptions.navigateLegacy(tab.nextUrl);
            return;
          }
          changeTab(index);
        });
        item.append(title);
        wrapper.append(item);
        nodes.push(wrapper);
      });
      refs.tabList.replaceChildren(...nodes);
      tabResizeObserver?.disconnect();
      if (typeof ResizeObserver === 'function') {
        tabResizeObserver = new ResizeObserver(() => updateActiveLine());
        tabResizeObserver.observe(refs.tabList);
      }
      updateActiveLine();
    }

    function updateActiveLine() {
      if (destroyed) return;
      window.cancelAnimationFrame(lineFrame);
      lineFrame = window.requestAnimationFrame(() => {
        const line = refs.tabList.querySelector('.adm-tabs-tab-line');
        const wrapper = refs.tabList.querySelector(`[data-tab-index="${currentTabIndex}"]`)?.closest('.adm-tabs-tab-wrapper');
        if (!line || !wrapper) return;
        const lineWidth = Math.min(30, wrapper.getBoundingClientRect().width);
        const left = wrapper.offsetLeft + (wrapper.offsetWidth - lineWidth) / 2;
        line.style.width = `${lineWidth}px`;
        line.style.transform = `translate3d(${left}px, 0px, 0px)`;
      });
    }

    function syncRefreshButton() {
      const activeTab = tabs[currentTabIndex];
      const visible = refreshVisible && activeTab && !activeTab.isFeat && activeTab.id !== 'vip' && !activeTab.nextUrl;
      if (refs.refresh) refs.refresh.style.display = visible ? 'block' : 'none';
    }

    function syncSelection() {
      const activeTab = tabs[currentTabIndex];
      const vipActive = activeTab?.id === 'vip';
      refs.tabList.querySelectorAll('[role="tab"]').forEach((item) => {
        const active = Number(item.dataset.tabIndex) === currentTabIndex;
        item.classList.toggle('adm-tabs-tab-active', active);
        item.setAttribute('aria-selected', String(active));
      });
      tabs.forEach((tab, index) => {
        if (tab.content) tab.content.style.display = index === currentTabIndex ? 'block' : 'none';
      });
      refs.course.classList.toggle('vip-page-active', vipActive);
      document.querySelector('.adm-tabs.course-tabs')?.classList.toggle('vip-tab-active', vipActive);
      if (refs.vipBackground) refs.vipBackground.style.display = vipActive ? 'block' : 'none';
      updateActiveLine();
      syncRefreshButton();
    }

    async function fetchTabData(tab, force = false) {
      if (!tab || tab.nextUrl || tab.id === 'vip' || tab.isFeat) return;
      if (!force && tab.blocks.length) return;
      tab.loading = true;
      tab.blocks = [];
      renderTabContent(tab);
      syncRefreshButton();
      try {
        const payload = await ShanbayApi.get('/wordsutils/course_tab/azs', { tab_id: tab.id });
        tab.blocks = mapBlocks(payload?.objects || [], Boolean(payload?.isNoPicLayout));
      } catch (error) {
        tab.blocks = [];
        refs.content.dataset.courseError = error?.message || String(error);
      } finally {
        tab.loading = false;
        renderTabContent(tab);
        syncRefreshButton();
      }
    }

    function changeTab(index) {
      currentTabIndex = Number(index) || 0;
      syncSelection();
      const tab = tabs[currentTabIndex];
      if (tab && !tab.isFeat) void fetchTabData(tab);
      window.scrollTo(0, 0);
      lastScrollY = 0;
    }

    async function loadPersonalSetting() {
      try {
        const payload = await ShanbayApi.get('/lune/personal_setting');
        personalizedRecommendation = Boolean(payload?.recommend_option);
        const first = tabs[0];
        if (first && !destroyed) renderTabContent(first);
      } catch (error) {
        refs.content.dataset.courseRecommendationError = error?.message || String(error);
      }
    }

    async function loadVipTab(tab) {
      const year = new URLSearchParams(location.search).get('kaoyan_year') || '2026';
      try {
        const payload = await ShanbayApi.get('/wordsutils/course_tab_kaoyan/selected', {
          platform: 'android',
          kaoyan_year: year,
        });
        tab.vipPartitions = payload?.objects || [];
        tab.content?.setAttribute('data-vip-state', 'ready');
      } catch (error) {
        tab.vipPartitions = [];
        tab.content?.setAttribute('data-vip-state', 'unavailable');
        refs.content.dataset.courseVipError = error?.message || String(error);
      }
      if (!destroyed) renderTabContent(tab);
    }

    function handleScroll() {
      const scrollTop = Number(window.pageYOffset) || 0;
      refreshVisible = scrollTop <= lastScrollY;
      lastScrollY = scrollTop;
      syncRefreshButton();
    }

    async function refreshCurrentTab() {
      const tab = tabs[currentTabIndex];
      if (!tab || tab.loading || tab.isFeat || tab.id === 'vip' || tab.nextUrl) return;
      refreshVisible = false;
      syncRefreshButton();
      refs.refresh.classList.add('loading_2Y8a-');
      try {
        await fetchTabData(tab, true);
      } finally {
        refs.refresh.classList.remove('loading_2Y8a-');
      }
    }

    refs.refresh?.addEventListener('click', () => void refreshCurrentTab());
    window.addEventListener('scroll', handleScroll, { passive: true });

    function endTabDrag(event) {
      if (!tabDrag || event.pointerId !== tabDrag.pointerId) return;
      const list = refs.tabList;
      if (tabDrag.moved) suppressTabClick = true;
      tabDrag = null;
      list.classList.remove('is-dragging');
      try { list.releasePointerCapture(event.pointerId); } catch {}
      window.setTimeout(() => { suppressTabClick = false; }, 0);
    }
    refs.tabList?.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      const list = refs.tabList;
      tabDrag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startScrollLeft: list.scrollLeft,
        moved: false,
      };
      list.classList.add('is-dragging');
    });
    refs.tabList?.addEventListener('pointermove', (event) => {
      if (!tabDrag || event.pointerId !== tabDrag.pointerId) return;
      const delta = event.clientX - tabDrag.startX;
      if (!tabDrag.moved && Math.abs(delta) > 4) {
        tabDrag.moved = true;
        try { refs.tabList.setPointerCapture(event.pointerId); } catch {}
      }
      if (!tabDrag.moved) return;
      event.preventDefault();
      refs.tabList.scrollLeft = tabDrag.startScrollLeft - delta;
    });
    refs.tabList?.addEventListener('pointerup', endTabDrag);
    refs.tabList?.addEventListener('pointercancel', endTabDrag);
    refs.tabList?.addEventListener('click', (event) => {
      if (!suppressTabClick) return;
      event.preventDefault();
      event.stopPropagation();
    }, true);

    async function boot() {
      ShanbayApi.markSource('loading');
      try {
        const data = await ShanbayApi.get('/pokedex/catalog');
        const categories = data?.categories || [];
        pokedexBookId = String(data?.book?.id || '');
        tabs = (data?.groups || []).map((group) => ({
          id: group.key,
          name: group.name || '\u672a\u77e5',
          cornerPicUrl: '',
          isFeat: false,
          pokedex: true,
          nextUrl: null,
          loading: false,
          blocks: [{
            desc: { id: group.key, icon: GROUP_ICONS[group.key] || '', name: group.name, layout: LAYOUT.FEAT_LAYOUT4 },
            items: categories.filter((category) => category.group_key === group.key).map(mapPokedexCategory),
          }],
          content: null,
          vipPartitions: null,
        }));
        currentTabIndex = 0;
        renderTabs();
        renderTabContents();
        syncSelection();
        refs.content.dataset.pokedexSource = 'postgresql';
        refs.content.dataset.pokedexCategories = String(categories.length);
        refs.content.dataset.pokedexBookId = pokedexBookId;
        refs.content.dataset.pokedexBookName = data?.book?.name || '';
        ShanbayApi.markSource('api');
      } catch (error) {
        ShanbayApi.markSource('unavailable', { reason: error?.message || String(error) });
        refs.content.dataset.courseError = error?.message || String(error);
      }
    }

    void boot();
  })();

  return () => {
    destroyed = true;
    tabResizeObserver?.disconnect();
    window.cancelAnimationFrame(lineFrame);
    environment.cleanup();
  };
}

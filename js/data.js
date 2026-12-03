/* 菜单与定制选项数据 —— 价格单位：元 */
window.MENU = [
  {
    id: 'americano', name: '美式', en: 'Americano', price: 22,
    desc: '双份浓缩兑入清水，干净明亮，回甘悠长。',
    base: 'americano',
    defaults: { size: 'L', temp: 'hot', shots: 2, milk: 'none', sweet: 0, syrups: [], topping: 'none' }
  },
  {
    id: 'latte', name: '拿铁', en: 'Caffè Latte', price: 28,
    desc: '浓缩与丝滑牛奶的经典比例，温柔而饱满。',
    base: 'espresso',
    defaults: { size: 'L', temp: 'hot', shots: 2, milk: 'whole', sweet: 0, syrups: [], topping: 'none' }
  },
  {
    id: 'cappuccino', name: '卡布奇诺', en: 'Cappuccino', price: 28,
    desc: '厚实绵密的奶泡，咖啡香气更为突出。',
    base: 'espresso',
    defaults: { size: 'M', temp: 'hot', shots: 2, milk: 'whole', sweet: 0, syrups: [], topping: 'foam' }
  },
  {
    id: 'flatwhite', name: '馥芮白', en: 'Flat White', price: 30,
    desc: '浓郁的芮斯崔朵搭配薄层微奶泡，醇厚细腻。',
    base: 'espresso',
    defaults: { size: 'M', temp: 'hot', shots: 3, milk: 'whole', sweet: 0, syrups: [], topping: 'none' }
  },
  {
    id: 'mocha', name: '摩卡', en: 'Caffè Mocha', price: 32,
    desc: '黑巧克力酱、浓缩与牛奶，顶部一朵奶油云。',
    base: 'espresso', chocolate: true,
    defaults: { size: 'L', temp: 'hot', shots: 2, milk: 'whole', sweet: 2, syrups: [], topping: 'cream' }
  },
  {
    id: 'coldbrew', name: '冷萃', en: 'Cold Brew', price: 30,
    desc: '低温慢萃 16 小时，顺滑低酸，带可可尾韵。',
    base: 'coldbrew', icedOnly: true,
    defaults: { size: 'L', temp: 'ice', shots: 2, milk: 'none', sweet: 0, syrups: [], topping: 'none' }
  }
];

window.OPTIONS = {
  size: {
    label: '杯型',
    items: [
      { value: 'M', label: '中杯', hint: '355ml', price: 0 },
      { value: 'L', label: '大杯', hint: '473ml', price: 3 },
      { value: 'XL', label: '超大杯', hint: '591ml', price: 5 }
    ]
  },
  temp: {
    label: '温度',
    items: [
      { value: 'hot', label: '热', price: 0 },
      { value: 'ice', label: '冰', price: 0 }
    ]
  },
  shots: { label: '浓缩份数', min: 1, max: 4, pricePerExtra: 4 },
  milk: {
    label: '奶类',
    items: [
      { value: 'whole', label: '全脂奶', price: 0 },
      { value: 'skim', label: '脱脂奶', price: 0 },
      { value: 'oat', label: '燕麦奶', price: 3 },
      { value: 'almond', label: '杏仁奶', price: 3 },
      { value: 'none', label: '不加奶', price: 0 }
    ]
  },
  sweet: {
    label: '甜度',
    items: ['无糖', '三分糖', '五分糖', '七分糖', '全糖']
  },
  syrups: {
    label: '风味糖浆',
    hint: '可多选',
    items: [
      { value: 'vanilla', label: '香草', price: 3 },
      { value: 'caramel', label: '焦糖', price: 3 },
      { value: 'hazelnut', label: '榛果', price: 3 },
      { value: 'osmanthus', label: '桂花', price: 3 }
    ]
  },
  topping: {
    label: '顶部',
    items: [
      { value: 'none', label: '无', price: 0 },
      { value: 'foam', label: '绵密奶泡', price: 0 },
      { value: 'cream', label: '奶油顶', price: 4 },
      { value: 'cinnamon', label: '肉桂粉', price: 0 }
    ]
  }
};

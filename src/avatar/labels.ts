const categories: Record<string, string> = {
	skin: 'Tom de pele',
	hair: 'Cabelo',
	hairColor: 'Cor do cabelo',
	top: 'Parte de cima',
	topColor: 'Cor da parte de cima',
	bottom: 'Parte de baixo',
	bottomColor: 'Cor da parte de baixo',
	shoes: 'Calçado',
	shoeColor: 'Cor do calçado',
	glasses: 'Óculos',
};

const options: Record<string, string> = {
	'skin-01': 'Tom 1',
	'skin-02': 'Tom 2',
	'skin-03': 'Tom 3',
	'skin-04': 'Tom 4',
	'skin-05': 'Tom 5',
	'skin-06': 'Tom 6',
	short: 'Curto',
	'side-part': 'Repartido',
	curly: 'Cacheado',
	afro: 'Afro',
	long: 'Longo',
	bun: 'Coque',
	braids: 'Tranças',
	bald: 'Careca',
	'hair-black': 'Preto',
	'hair-dark-brown': 'Castanho-escuro',
	'hair-brown': 'Castanho',
	'hair-blonde': 'Loiro',
	'hair-ginger': 'Ruivo',
	'hair-gray': 'Grisalho',
	tshirt: 'Camiseta',
	shirt: 'Camisa',
	overalls: 'Macacão',
	apron: 'Avental',
	'clothing-purple': 'Roxo',
	'clothing-blue': 'Azul',
	'clothing-yellow': 'Amarelo',
	'clothing-paper': 'Papel',
	'clothing-white': 'Branco',
	'clothing-gray': 'Cinza',
	'clothing-ink': 'Tinta',
	'clothing-green': 'Verde',
	trousers: 'Calça',
	shorts: 'Shorts',
	skirt: 'Saia',
	'bottoms-denim': 'Jeans',
	'bottoms-ink': 'Tinta',
	'bottoms-khaki': 'Cáqui',
	'bottoms-sage': 'Sálvia',
	'bottoms-gray': 'Cinza',
	'bottoms-paper': 'Papel',
	sneakers: 'Tênis',
	boots: 'Botas',
	ink: 'Tinta',
	paper: 'Papel',
	brown: 'Marrom',
	none: 'Sem óculos',
	glasses: 'Óculos',
};

const directions: Record<string, string> = {
	down: 'Frente',
	left: 'Esquerda',
	right: 'Direita',
	up: 'Costas',
};

export function categoryLabel(id: string, fallback: string): string {
	return categories[id] ?? fallback;
}

export function optionLabel(id: string, fallback: string): string {
	return options[id] ?? fallback;
}

export function directionLabel(id: string): string {
	return directions[id] ?? id;
}

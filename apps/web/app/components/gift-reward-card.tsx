import './gift-reward-card.css';
export type GiftReward={name:string;imageId?:string;originalPrice?:number};
export function GiftRewardCard({gift,en,cancelled=false}:{gift:GiftReward;en:boolean;cancelled?:boolean}){
 return <div className="gift-reward-card">{gift.imageId?<img src={'/api/v1/media/'+gift.imageId} alt={gift.name} width={84} height={84} loading="lazy"/>:<div className="gift-reward-placeholder" aria-hidden="true">🎁</div>}<div><span className="gift-reward-badge">{cancelled?(en?'CANCELLED':'ĐÃ HỦY'):(en?'COMPLIMENTARY GIFT':'QUÀ TẶNG KÈM')}</span><strong className="gift-reward-name">{gift.name}</strong>{!cancelled&&<div className="gift-reward-prices">{Number(gift.originalPrice)>0&&<del aria-label={en?'Regular price':'Giá bán'}>{new Intl.NumberFormat(en?'en-US':'vi-VN').format(gift.originalPrice!)} ₫</del>}<b>{en?'Free · 0₫':'Miễn phí · 0đ'}</b></div>}</div></div>;
}

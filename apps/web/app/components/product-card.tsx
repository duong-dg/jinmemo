import {UiIcon} from './ui-icon';
import {FavoriteButton} from './favorite-button';
import{adultStartingOffer}from'../../lib/retail-price';
import { translator, localizedPath, type Locale } from '../../lib/i18n';
import Link from 'next/link';
import { Product, imageUrl } from '../../lib/content-api';
export function ProductCard({ product, index = 0, anchorId, compactMobile = false, locale = 'vi' }: {
    product: Product;
    index?: number;
    anchorId?: string;
    compactMobile?: boolean;
    locale?: Locale;
}) { const t = translator(locale); const offer = adultStartingOffer(product),price=offer?.price??null; const style = product.bookingKind === 'TOUR' ? 'local' : index % 2 ? 'hills' : 'memories'; return <div className="product-card-shell"><FavoriteButton productId={product.id} compact/><Link href={localizedPath(`/ve/${product.slug}`, locale)} className="card" id={anchorId}><div className={`card-art ${style}`}>{product.cover ? <img className="card-cover" src={imageUrl(product.cover)} alt={product.cover.alt || product.name} width={600} height={400} loading={index===0?'eager':'lazy'} fetchPriority={index===0?'high':'auto'}/> : <span className="card-icon" aria-hidden="true">{product.bookingKind === 'TOUR' ? '☼' : '◒'}</span>}<span className="badge">{product.typeName || t("VÉ & TRẢI NGHIỆM")}</span><span className="place"><UiIcon name="pin" size={13}/> {product.destination}</span></div><div className="card-body"><h3>{product.name}</h3>{compactMobile&&<span className="card-mobile-location"><UiIcon name="pin" size={13}/> {product.destination}</span>}<p>{product.description}</p><div className="card-bottom"><span>{t("Từ")}{' '}<strong>{offer&&offer.originalPrice>offer.price&&<del className="online-original-price">{offer.originalPrice.toLocaleString('vi-VN')}đ</del>}{price === null ? t("Liên hệ") : price.toLocaleString('vi-VN') + 'đ'}</strong><small>{product.transport?(product.transport.mode==='PRIVATE'?(locale==='en'?' / trip':' / chuyến'):(locale==='en'?' / seat':' / chỗ')):t(' / khách')}<span className="card-price-note">{product.demo ? t(" · giá mẫu") : t(" · giá cơ bản")}</span></small></span><span className="round-arrow" aria-hidden="true"><UiIcon/></span></div></div></Link></div>; }

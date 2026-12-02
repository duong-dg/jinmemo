'use client';
import {useEffect,useState} from 'react';
import type {RideLink} from '../../lib/content-api';
import {PublicReviews} from './public-reviews';
import {RelatedRides} from './related-rides';
import {useLocale} from './locale-context';
import './engagement.css';
export function ProductEngagement({productId}:{productId:string}){const locale=useLocale(),[rides,setRides]=useState<RideLink[]>([]);useEffect(()=>{let active=true;setRides([]);void fetch('/api/v1/engagement/products/'+encodeURIComponent(productId)+'/rides?lang='+locale,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{if(active)setRides(data?.data||[]);}).catch(()=>{});return()=>{active=false;};},[productId,locale]);return <><RelatedRides rides={rides} locale={locale}/><PublicReviews key={productId+':'+locale} productId={productId} locale={locale}/></>;}
export {BookingReview} from './booking-review';

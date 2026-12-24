"use strict";
// Place-photo gallery for Santa’s location details.
let photoCity="";
function renderPhotos(city){
  const key=city?.name??"North Pole";
  if(key===photoCity)return;
  photoCity=key;
  const box=document.getElementById("placePhotoGallery");box.replaceChildren();
  const data=typeof PLACE_PHOTOS!=="undefined"?PLACE_PHOTOS[key]:undefined;
  const heading=document.createElement("h3");heading.textContent="📸 "+key+" in pictures";box.append(heading);
  if(!data?.images?.length){
    const a=document.createElement("a");
    a.textContent="Explore photos on Wikimedia Commons";
    a.href="https://commons.wikimedia.org/wiki/Special:MediaSearch?type=image&search="+encodeURIComponent(key+" "+(city?.country??""));
    a.target="_blank";a.rel="noopener noreferrer";box.append(a);return;
  }
  const grid=document.createElement("div");grid.className="place-photo-grid";
  for(const pic of data.images){
    const figure=document.createElement("figure"), a=document.createElement("a"),img=document.createElement("img"), caption=document.createElement("figcaption");
    a.href=pic.source;a.target="_blank";a.rel="noopener noreferrer";
    img.src=pic.url;img.alt=pic.title;img.loading="lazy";img.referrerPolicy="no-referrer";img.addEventListener("error",()=>{img.hidden=true;a.textContent="View photograph on Wikimedia Commons"});
    a.append(img);
    const title=document.createElement("span");title.textContent=pic.title;
    const credit=document.createElement("small");credit.textContent=pic.credit+" · ";
    const license=document.createElement("a");license.textContent=pic.license;license.href=pic.licenseUrl||pic.source;license.target="_blank";license.rel="noopener noreferrer";
    credit.append(license);caption.append(title,credit);figure.append(a,caption);grid.append(figure);
  }
  box.append(grid);
}

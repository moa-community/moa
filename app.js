/* MOA Community Board
   필수: 게시글 CRUD, 검색/분류, 상세/댓글, LocalStorage
   선택: fetch JSON, Chart.js, jQuery 시각효과 */
$(function () {
  "use strict";

  const STORAGE_KEY = "moa-community-posts-v1";
  const PAGE_SIZE = 6;
  let posts = [];
  let selectedCategory = "전체";
  let searchKeyword = "";
  let currentPage = 1;
  let editingId = null;
  let activeDetailId = null;
  let chart = null;
  let toastTimer = null;

  const $postList = $("#postList");
  const $status = $("#statusMessage");

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[ch]);

  const makeId = () => (window.crypto && crypto.randomUUID)
    ? crypto.randomUUID() : "post-" + Date.now() + "-" + Math.random().toString(16).slice(2);

  const todayKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  };

  const dateText = (iso) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,"0")}.${String(d.getDate()).padStart(2,"0")}`;
  };

  function showStatus(message, type) {
    $status.removeClass("loading success error").addClass(type).text(message).stop(true,true).fadeIn(180);
    if (type === "success") {
      setTimeout(() => $status.fadeOut(350), 2200);
    }
  }

  function showToast(message) {
    $("#toast").text(message).addClass("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("#toast").removeClass("show"), 2300);
  }

  function savePosts() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
      return true;
    } catch (error) {
      showStatus("저장 공간이 부족해 데이터를 저장하지 못했습니다.", "error");
      return false;
    }
  }

  function normalizePosts(data) {
    if (!Array.isArray(data)) throw new Error("게시글 데이터 형식이 올바르지 않습니다.");
    return data.map(item => ({
      id: String(item.id || makeId()),
      category: ["공지사항","자유게시판","질문게시판"].includes(item.category) ? item.category : "자유게시판",
      title: String(item.title || "제목 없음"),
      content: String(item.content || ""),
      author: String(item.author || "익명"),
      createdAt: item.createdAt || new Date().toISOString(),
      views: Number(item.views || 0),
      comments: Array.isArray(item.comments) ? item.comments : []
    }));
  }

  async function loadPosts() {
    showStatus("게시글 데이터를 불러오는 중입니다...", "loading");
    try {
      // 별도 JSON 파일을 fetch로 조회합니다. 최초 실행 시 샘플 게시글을 불러옵니다.
      const response = await fetch("./posts.json", { cache: "no-store" });
      if (!response.ok) throw new Error("샘플 데이터 요청 실패");
      const sampleData = normalizePosts(await response.json());
      const saved = localStorage.getItem(STORAGE_KEY);
      posts = saved ? normalizePosts(JSON.parse(saved)) : sampleData;
      if (!saved) savePosts();
      renderAll();
      showStatus("게시글 데이터를 불러왔습니다.", "success");
    } catch (error) {
      // GitHub Pages에서도 JSON 파일이 정상 배포되면 위 경로가 작동합니다.
      // fetch 실패 시 저장된 데이터가 있다면 이를 이용합니다.
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) throw error;
        posts = normalizePosts(JSON.parse(saved));
        renderAll();
        showStatus("저장된 게시글을 불러왔습니다. 샘플 데이터 연결은 실패했습니다.", "error");
      } catch (fallbackError) {
        posts = [];
        renderAll();
        showStatus("데이터를 불러오지 못했습니다. 새 게시글을 작성해 시작할 수 있습니다.", "error");
      }
    }
  }

  function categoryClass(category) {
    return category === "질문게시판" ? "qna" : category === "공지사항" ? "notice" : "";
  }

  function filteredPosts() {
    let result = posts.filter(post => {
      const categoryMatch = selectedCategory === "전체" || post.category === selectedCategory;
      const key = searchKeyword.toLocaleLowerCase();
      const searchMatch = !key || post.title.toLocaleLowerCase().includes(key) ||
        post.content.toLocaleLowerCase().includes(key) || post.author.toLocaleLowerCase().includes(key);
      return categoryMatch && searchMatch;
    });
    const sort = $("#sortSelect").val();
    result.sort((a,b) => sort === "oldest" ? new Date(a.createdAt)-new Date(b.createdAt)
      : sort === "views" ? b.views-a.views : new Date(b.createdAt)-new Date(a.createdAt));
    return result;
  }

  function renderPosts() {
    const result = filteredPosts();
    const totalPages = Math.max(1, Math.ceil(result.length / PAGE_SIZE));
    currentPage = Math.min(currentPage, totalPages);
    const start = (currentPage - 1) * PAGE_SIZE;
    const visible = result.slice(start, start + PAGE_SIZE);
    $("#resultSummary").text(`총 ${result.length}개의 게시글`);
    $("#emptyState").toggleClass("hidden", result.length !== 0);
    $postList.toggleClass("hidden", result.length === 0);

    $postList.html(visible.map(post => `
      <article class="post-item" data-id="${escapeHtml(post.id)}" tabindex="0" role="button" aria-label="${escapeHtml(post.title)} 상세 보기">
        <span class="category ${categoryClass(post.category)}">${escapeHtml(post.category)}</span>
        <div class="post-main"><h3 class="post-title">${escapeHtml(post.title)}</h3><p class="post-preview">${escapeHtml(post.content.replace(/\s+/g," ").slice(0,90))}</p></div>
        <div class="post-meta"><span><strong>${escapeHtml(post.author)}</strong></span><span>${dateText(post.createdAt)}</span></div>
        <div class="post-views">조회수<strong>${post.views}</strong></div>
      </article>`).join(""));

    const $pagination = $("#pagination").empty();
    if (result.length > PAGE_SIZE) {
      for (let i=1; i<=totalPages; i++) {
        $("<button>", {class:"page-btn"+(i===currentPage?" active":""), text:i, "aria-label":`${i}페이지`})
          .on("click", () => { currentPage=i; renderPosts(); $("html,body").animate({scrollTop:$("#boardSection").offset().top-85},250); })
          .appendTo($pagination);
      }
    }
  }

  function renderStats() {
    const todayCount = posts.filter(p => String(p.createdAt).slice(0,10) === todayKey()).length;
    const commentCount = posts.reduce((sum,p) => sum + p.comments.length, 0);
    $("#totalPosts").text(posts.length);
    $("#todayPosts").text(todayCount);
    $("#totalComments").text(commentCount);
    $("#countAll").text(posts.length);

    const counts = ["공지사항","자유게시판","질문게시판"].map(cat => posts.filter(p => p.category===cat).length);
    const ctx = document.getElementById("categoryChart");
    if (!ctx || !window.Chart) return;
    if (chart) chart.destroy();
    chart = new Chart(ctx, {
      type:"doughnut",
      data:{labels:["공지사항","자유게시판","질문게시판"],datasets:[{data:counts,backgroundColor:["#f3a77d","#7565e8","#65c6a5"],borderWidth:0,hoverOffset:7}]},
      options:{responsive:true,maintainAspectRatio:false,cutout:"68%",plugins:{legend:{position:"bottom",labels:{usePointStyle:true,pointStyle:"circle",padding:22,font:{family:"Pretendard",size:11}}},tooltip:{callbacks:{label:(context)=>` ${context.label}: ${context.raw}개`}}}}
    });
  }

  function renderAll() { renderPosts(); renderStats(); }

  function openWrite(post=null) {
    editingId = post ? post.id : null;
    $("#modalTitle").text(post ? "게시글 수정" : "새 게시글 작성");
    $("#submitPost").text(post ? "수정 완료" : "게시글 등록");
    $("#postCategory").val(post ? post.category : "자유게시판");
    $("#postAuthor").val(post ? post.author : "");
    $("#postTitle").val(post ? post.title : "");
    $("#postContent").val(post ? post.content : "");
    $("#contentCount").text(`${post ? post.content.length : 0} / 3000`);
    $("#writeModal").removeClass("hidden").hide().fadeIn(180);
    setTimeout(() => $("#postTitle").trigger("focus"), 200);
  }

  function closeWrite() {
    $("#writeModal").fadeOut(150, function(){ $(this).addClass("hidden"); });
    $("#postForm")[0].reset();
    editingId = null;
  }

  function openDetail(id) {
    const post = posts.find(p => p.id === id);
    if (!post) return;
    activeDetailId = id;
    post.views += 1;
    savePosts();
    renderAll();
    renderDetail(post);
    $("#detailModal").removeClass("hidden").hide().fadeIn(180);
  }

  function renderDetail(post) {
    $("#detailContent").html(`
      <span class="category detail-category ${categoryClass(post.category)}">${escapeHtml(post.category)}</span>
      <h2 class="detail-title" id="detailTitle">${escapeHtml(post.title)}</h2>
      <div class="detail-meta">${escapeHtml(post.author)} · ${dateText(post.createdAt)} · 조회 ${post.views}</div>
      <div class="detail-body">${escapeHtml(post.content)}</div>
      <div class="detail-actions"><button class="small-btn" id="editCurrent">수정</button><button class="small-btn danger" id="deleteCurrent">삭제</button></div>
      <h3 class="comment-heading">댓글 ${post.comments.length}개</h3>
      <form class="comment-form" id="commentForm"><input id="commentAuthor" maxlength="20" placeholder="이름" aria-label="댓글 작성자" required><input id="commentText" maxlength="300" placeholder="댓글을 입력하세요" aria-label="댓글 내용" required><button type="submit">등록</button></form>
      <div id="commentList">${post.comments.map(c=>`<div class="comment-item"><div><strong>${escapeHtml(c.author)}</strong>${escapeHtml(c.text)}<br><small>${dateText(c.createdAt)}</small></div><button class="comment-delete" data-comment-id="${escapeHtml(c.id)}">삭제</button></div>`).join("") || '<p style="font-size:11px;color:#aaa;padding:15px 0">첫 댓글을 남겨보세요.</p>'}</div>
    `);
  }

  function closeDetail() {
    $("#detailModal").fadeOut(150, function(){ $(this).addClass("hidden"); });
    activeDetailId = null;
  }

  // jQuery 이벤트 처리 + DOM 조작: 분류 탭
  $("#categoryTabs").on("click", ".tab", function(){
    $("#categoryTabs .tab").removeClass("active");
    $(this).addClass("active");
    selectedCategory = $(this).data("category");
    currentPage = 1;
    renderPosts();
  });

  $("#searchInput").on("input", function(){
    searchKeyword = $(this).val().trim();
    currentPage = 1;
    renderPosts();
  });
  $("#clearSearch").on("click", function(){ $("#searchInput").val("").trigger("input").trigger("focus"); });
  $("#sortSelect").on("change", function(){ currentPage=1; renderPosts(); });
  $("#resetFilters").on("click", function(){
    selectedCategory="전체"; searchKeyword=""; currentPage=1;
    $("#searchInput").val(""); $("#categoryTabs .tab").removeClass("active").first().addClass("active");
    renderPosts();
  });

  $("#postList").on("click", ".post-item", function(){ openDetail(String($(this).data("id"))); });
  $("#postList").on("keydown", ".post-item", function(e){ if(e.key==="Enter"||e.key===" "){e.preventDefault();openDetail(String($(this).data("id")));} });

  $("#openWriteTop,#openWriteHero,#openWriteMain").on("click", () => openWrite());
  $("#closeWrite,#cancelWrite").on("click", closeWrite);
  $("#writeModal").on("click", function(e){ if(e.target===this) closeWrite(); });
  $("#postContent").on("input", function(){ $("#contentCount").text(`${$(this).val().length} / 3000`); });

  $("#postForm").on("submit", function(e){
    e.preventDefault();
    const category=$("#postCategory").val();
    const author=$("#postAuthor").val().trim();
    const title=$("#postTitle").val().trim();
    const content=$("#postContent").val().trim();
    if(!author||!title||!content){ showToast("모든 항목을 입력해 주세요."); return; }
    if(editingId){
      const post=posts.find(p=>p.id===editingId);
      if(post) Object.assign(post,{category,author,title,content});
      showToast("게시글이 수정되었습니다.");
    }else{
      posts.unshift({id:makeId(),category,author,title,content,createdAt:new Date().toISOString(),views:0,comments:[]});
      showToast("게시글이 등록되었습니다.");
    }
    savePosts(); renderAll(); closeWrite(); showStatus("변경 사항이 저장되었습니다.","success");
  });

  $("#closeDetail").on("click",closeDetail);
  $("#detailModal").on("click",function(e){if(e.target===this)closeDetail();});

  // 상세보기 내부 버튼은 동적으로 생성되므로 위임 방식으로 이벤트 연결
  $("#detailContent").on("click","#editCurrent",function(){
    const post=posts.find(p=>p.id===activeDetailId);
    if(post){closeDetail();openWrite(post);}
  });
  $("#detailContent").on("click","#deleteCurrent",function(){
    if(!confirm("이 게시글을 삭제할까요? 댓글도 함께 삭제됩니다."))return;
    posts=posts.filter(p=>p.id!==activeDetailId);
    savePosts();closeDetail();renderAll();showToast("게시글이 삭제되었습니다.");
  });
  $("#detailContent").on("submit","#commentForm",function(e){
    e.preventDefault();
    const author=$("#commentAuthor").val().trim(), text=$("#commentText").val().trim();
    const post=posts.find(p=>p.id===activeDetailId);
    if(!post||!author||!text)return;
    post.comments.push({id:makeId(),author,text,createdAt:new Date().toISOString()});
    savePosts();renderAll();renderDetail(post);showToast("댓글이 등록되었습니다.");
  });
  $("#detailContent").on("click",".comment-delete",function(){
    const post=posts.find(p=>p.id===activeDetailId);
    if(!post)return;
    const commentId=String($(this).data("comment-id"));
    post.comments=post.comments.filter(c=>c.id!==commentId);
    savePosts();renderAll();renderDetail(post);showToast("댓글이 삭제되었습니다.");
  });

  // jQuery 확장: 메뉴 이동 시 부드러운 스크롤 + 체이닝 효과
  $('a[href^="#"]').on("click",function(e){
    const target=$(this).attr("href");
    if(target && target.length>1 && $(target).length){
      e.preventDefault();
      $("html, body").stop().animate({scrollTop:$(target).offset().top-75},450);
      $(".nav-link").removeClass("active");
      $(this).addClass("active");
    }
  });

  $(document).on("keydown",function(e){
    if(e.key==="Escape"){closeWrite();closeDetail();}
  });

  loadPosts();
});

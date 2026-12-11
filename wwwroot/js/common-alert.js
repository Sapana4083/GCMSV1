// ============================================
// COMMON BOOTSTRAP ALERT
// ============================================

let alertTimer;

function showBootstrapAlert(type, message) {

    clearTimeout(alertTimer);

    const alertHtml = `
        <div class="alert alert-${type} alert-dismissible fade show shadow-sm"
             role="alert">
            <strong>${type === "success" ? "Success!" : "Notice!"}</strong>
            <span class="alert-message"></span>
            <button type="button" class="btn-close"
                    data-bs-dismiss="alert"
                    aria-label="Close"></button>
        </div>
    `;

    const alertElement = $(alertHtml);

    alertElement.find(".alert-message").text(message);

    $("#alertContainer").empty().append(alertElement);

    // Automatically hide after 5 seconds
    alertTimer = setTimeout(function () {

        alertElement.fadeOut(300, function () {
            $(this).remove();
        });

    }, 5000);

    // Scroll to alert
    $("html, body").animate({
        scrollTop: $("#alertContainer").offset().top - 100
    }, 300);
}
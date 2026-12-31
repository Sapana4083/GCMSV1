// @ts-nocheck
        $(document).ready(function () {
            $('#tblVcLink').DataTable({
                dom: 'lBfrtip',
                responsive: true,
                autoWidth: false,
                pageLength: 10,
                lengthMenu: [[10, 25, 50, 100], [10, 25, 50, 100]],
                paging: true,
                searching: true,
                ordering: true,
                info: true,
                buttons: [
                    { extend: 'print', title: 'VC Link' },
                    { extend: 'excelHtml5', title: 'VC Link' }
                ]
            });
        });

        $("#btnPrint").click(function () { window.print(); });

        $("#btnExcel").click(function () {
            let html = document.getElementById("tblVcLink").outerHTML;
            let a = document.createElement('a');
            a.href = 'data:application/vnd.ms-excel,' + encodeURIComponent(html);
            a.download = 'VcLink.xls';
            a.click();
        });

        var vcLinkModal = new bootstrap.Modal(document.getElementById('vcLinkModal'));

        function clearErrors() {
            $("#errHearingDate, #errType, #errBench, #errVcLinkUrl").text('');
        }

        $("#btnAdd").click(function () {
            $("#TrnRcsatVclinkId, #HearingDate, #Type, #Bench, #VcLinkUrl").val('');
            clearErrors();
            vcLinkModal.show();
        });

        $(document).on("click", ".edit", function () {
            var id = $(this).data("id");

            $.get('/VcLink/GetVcLink', { id: id }, function (d) {
                if (!d) { GCMS.alert("No data returned from server"); return; }

                $("#TrnRcsatVclinkId").val(d.trnRcsatVclinkId);
                $("#HearingDate").val(d.hearingDate);
                $("#Type").val(d.type);
                $("#Bench").val(d.bench);
                $("#VcLinkUrl").val(d.vcLinkUrl);
                clearErrors();

                vcLinkModal.show();
            });
        });

        $("#btnSave").click(function () {
            var token = $('input[name="__RequestVerificationToken"]').val();
            let isValid = true;
            clearErrors();

            if (!$("#HearingDate").val()) { $("#errHearingDate").text("Hearing Date is required"); isValid = false; }
            if (!$("#Type").val()) { $("#errType").text("Cause List Type is required"); isValid = false; }
            if (!$("#Bench").val()) { $("#errBench").text("Bench Number is required"); isValid = false; }
            if (!$("#VcLinkUrl").val()) { $("#errVcLinkUrl").text("VC Link is required"); isValid = false; }
            if (!isValid) return;

            $.ajax({
                url: '/VcLink/SaveVcLink',
                type: 'POST',
                headers: { RequestVerificationToken: token },
                data: {
                    TrnRcsatVclinkId: $("#TrnRcsatVclinkId").val() || 0,
                    HearingDate: $("#HearingDate").val(),
                    Type: $("#Type").val(),
                    Bench: $("#Bench").val(),
                    VcLinkUrl: $("#VcLinkUrl").val()
                },
                success: function (r) {
                    if (r.success) { vcLinkModal.hide(); location.reload(); }
                    else { GCMS.alert(r.message); }
                },
                error: function () { GCMS.alert("Save Failed"); }
            });
        });
    
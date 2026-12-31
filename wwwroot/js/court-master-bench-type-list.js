// @ts-nocheck
        // ── Init ─────────────────────────────────────────────
        $(document).ready(function() {

            $('#tblBenchType').DataTable({

                dom: 'lBfrtip',

                responsive: true,
                autoWidth: false,

                pageLength: 10,

                lengthMenu: [
                    [10, 25, 50, 100],
                    [10, 25, 50, 100]
                ],

                paging: true,
                searching: true,
                ordering: true,
                info: true,

                columnDefs: [{
                    responsivePriority: 1,
                    targets: 6
                },
                {
                    responsivePriority: 2,
                    targets: 0
                }
                ],

                buttons: [{
                    extend: 'print',
                    title: 'Bench Type Master'
                },
                {
                    extend: 'excelHtml5',
                    title: 'Bench Type Master'
                }
                ]
            });

        });
        $("#btnPrint").click(function() {

            window.print();

        });

        $("#btnExcel").click(function() {

            let table = document.getElementById("tblBenchType");

            let html = table.outerHTML;

            let url = 'data:application/vnd.ms-excel,' +
                encodeURIComponent(html);

            let a = document.createElement('a');

            a.href = url;
            a.download = 'BenchTypeMaster.xls';

            a.click();

        });

        var benchTypeModal = new bootstrap.Modal(
            document.getElementById('benchTypeModal')
        );

        // ── Add Bench Type ─────────────────────────────────────
        $("#btnAddBenchType").click(function() {
            $("#BenchTypeMastId").val('');
            $("#CourtName").val('');
            $("#BenchTypeCode").val('');
            $("#BenchType").val('');
            $("#errBenchType").text('');
            $("#IsActive").prop("checked", false);
            benchTypeModal.show();
        });

        

        // ── Edit Bench Type ────────────────────────────────────
        $(document).on("click", ".edit", function() {
            var id = $(this).data("id");
            
            $.ajax({
                url: '/CourtMaster/GetBenchType',
                type: 'GET',
                data: {
                    id: id
                },
                success: function(data) {

                    console.log(data);

                    if (!data) {
                        GCMS.alert("No data returned from server");
                        return;
                    }

                    $("#BenchTypeMastId").val(data.benchTypeMastId);
                    $("#CourtName").val(data.courtName);
                    $("#BenchTypeCode").val(data.benchTypeCode);
                    $("#BenchType").val(data.benchType);
                    $("#IsActive").prop(
                        "checked",
                        data.isActive === "Y"
                    );
                    $("#errBenchType").text('');
                    benchTypeModal.show();
                }
            });
        });

        // ── Save Bench Type ────────────────────────────────────
        $("#btnSave").click(function() {
            
            var token = $('input[name="__RequestVerificationToken"]').val();
            let isValid = true;

            $("#errBenchType").text('');

            if ($("#BenchType").val().trim() === "") {
                $("#errBenchType").text("Bench Type is required");
                isValid = false;
            }

            if (!isValid)
                return;

            
            $.ajax({
                url: '/CourtMaster/SaveBenchType',
                type: 'POST',
                headers: {
                    RequestVerificationToken: token
                },
                data: {
                    BenchTypeMastId: $("#BenchTypeMastId").val() || 0,
                    CourtName: $("#CourtName").val(),
                    BenchTypeCode: $("#BenchTypeCode").val(),
                    BenchType: $("#BenchType").val(),
                    IsActive: $("#IsActive").is(":checked") ? 1 : 0
                },
              
                success: function(r) {
                    if (r.success) {
                        benchTypeModal.hide();
                        location.reload();
                    } else {
                        GCMS.alert(r.message);
                    }
                },
                error: function() {
                    GCMS.alert("Save Failed");
                }
            });
        });

    